import { useCallback, useRef, useState } from "react";
import { fetchRecipe } from "../lib/api.js";
import { validateRecipe, normalizeRecipe } from "../lib/validateRecipe.js";

/**
 * Owns the full lifecycle of "ask the model for a recipe":
 *   idle -> loading -> success | error
 *
 * Two failure modes get special handling because they're the ones that
 * actually bite in production:
 *
 * 1. Stale responses. If the user hits Generate twice (or edits and
 *    resubmits before the first call returns), an in-flight request from
 *    a previous submission must never overwrite state from a newer one.
 *    We solve this two ways at once: an AbortController cancels the
 *    previous request outright, and a monotonically increasing
 *    requestId double-checks that the response we're about to apply is
 *    still the most recent one asked for (belt and suspenders, since
 *    aborts can race with a response that already started parsing).
 *
 * 2. Bad shape. The server already validates, but a model can be forced
 *    into a corner the server doesn't catch, or a future change to the
 *    server could remove that guarantee. We validate again here and
 *    refuse to render anything that doesn't match the shape the UI needs.
 */
export function useRecipeGenerator() {
  const [status, setStatus] = useState("idle"); // idle | loading | error | success
  const [recipe, setRecipe] = useState(null);
  const [error, setError] = useState(null);

  const requestIdRef = useRef(0);
  const controllerRef = useRef(null);
  const lastParamsRef = useRef(null);

  const generate = useCallback(async (params) => {
    lastParamsRef.current = params;

    // Cancel whatever was in flight — its result is no longer relevant.
    if (controllerRef.current) controllerRef.current.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    const myRequestId = ++requestIdRef.current;

    setStatus("loading");
    setError(null);

    try {
      const raw = await fetchRecipe(params, controller.signal);

      // A newer request has since started; drop this result on the floor.
      if (myRequestId !== requestIdRef.current) return;

      const { valid, errors } = validateRecipe(raw);
      if (!valid) {
        setStatus("error");
        setError(`The model's response didn't match the expected shape (${errors[0]}).`);
        return;
      }

      setRecipe(normalizeRecipe(raw));
      setStatus("success");
    } catch (err) {
      if (err.name === "AbortError") return; // superseded, not a failure
      if (myRequestId !== requestIdRef.current) return;
      setStatus("error");
      setError(err.message || "Something went wrong talking to the model.");
    }
  }, []);

  const retry = useCallback(() => {
    if (lastParamsRef.current) generate(lastParamsRef.current);
  }, [generate]);

  const reset = useCallback(() => {
    if (controllerRef.current) controllerRef.current.abort();
    requestIdRef.current += 1;
    setStatus("idle");
    setRecipe(null);
    setError(null);
  }, []);

  return { status, recipe, error, generate, retry, reset };
}
