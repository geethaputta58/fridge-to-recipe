const BASE_URL = import.meta.env.VITE_API_URL || "";

export async function fetchRecipe({ ingredients, servings, dietary, simulate }, signal) {
  const res = await fetch(`${BASE_URL}/api/recipe`, {
    method: "POST",
    signal,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ingredients, servings, dietary, simulate })
  });

  let body;
  try {
    body = await res.json();
  } catch {
    throw new Error("The server sent back something that wasn't JSON.");
  }

  if (!res.ok) {
    const detail = Array.isArray(body?.details) ? body.details.join("; ") : body?.details;
    throw new Error([body?.error, detail].filter(Boolean).join(" — ") || `Request failed (${res.status})`);
  }

  return body;
}
