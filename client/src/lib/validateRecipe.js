// We validate again on the client even though the server already checked.
// The server can change, a proxy can mangle a response, a future provider
// swap can behave differently — the UI should never trust a payload just
// because it arrived with a 200.

export function validateRecipe(data) {
  const errors = [];

  if (!data || typeof data !== "object") {
    return { valid: false, errors: ["Response was not an object"] };
  }
  if (typeof data.title !== "string" || !data.title.trim()) {
    errors.push("Recipe has no title");
  }
  if (!Array.isArray(data.ingredients) || data.ingredients.length === 0) {
    errors.push("Recipe has no ingredients");
  } else {
    data.ingredients.forEach((ing, i) => {
      if (!ing || typeof ing.name !== "string" || !ing.name.trim()) {
        errors.push(`Ingredient #${i + 1} is missing a name`);
      }
    });
  }
  if (!Array.isArray(data.steps) || data.steps.length === 0) {
    errors.push("Recipe has no steps");
  } else {
    data.steps.forEach((step, i) => {
      if (!step || typeof step.text !== "string" || !step.text.trim()) {
        errors.push(`Step #${i + 1} is missing text`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

// Fills in safe defaults for optional fields so the rest of the app never
// has to guard against undefined. Only called once `validateRecipe` passes
// on the required fields.
export function normalizeRecipe(data) {
  return {
    title: data.title.trim(),
    description: typeof data.description === "string" ? data.description.trim() : "",
    servings: Number.isFinite(data.servings) && data.servings > 0 ? Math.round(data.servings) : 4,
    totalTimeMinutes: Number.isFinite(data.totalTimeMinutes) ? data.totalTimeMinutes : null,
    tags: Array.isArray(data.tags) ? data.tags.filter((t) => typeof t === "string" && t.trim()) : [],
    ingredients: data.ingredients.map((ing, i) => ({
      id: `ing-${i}`,
      name: ing.name.trim(),
      amount: Number.isFinite(ing.amount) ? ing.amount : null,
      unit: typeof ing.unit === "string" ? ing.unit.trim() : "",
      swap: typeof ing.swap === "string" ? ing.swap.trim() : ""
    })),
    steps: data.steps.map((step, i) => ({
      id: `step-${i}`,
      text: step.text.trim(),
      timerMinutes: Number.isFinite(step.timerMinutes) && step.timerMinutes > 0 ? step.timerMinutes : 0
    }))
  };
}
