import { useState } from "react";

const EXAMPLES = [
  "eggs, spinach, feta, half an onion",
  "leftover rice, soy sauce, one egg, frozen peas",
  "chickpeas, canned tomatoes, garlic, a bit of cream"
];

export default function IngredientInput({ onSubmit, disabled, devMode }) {
  const [ingredients, setIngredients] = useState("");
  const [servings, setServings] = useState(4);
  const [dietary, setDietary] = useState("");

  function handleSubmit(e, simulate) {
    e.preventDefault();
    if (!ingredients.trim()) return;
    onSubmit({ ingredients: ingredients.trim(), servings, dietary: dietary.trim(), simulate });
  }

  return (
    <form className="input-panel" onSubmit={handleSubmit}>
      <p className="input-eyebrow">What&rsquo;s in the fridge</p>
      <textarea
        className="input-textarea"
        placeholder="List whatever you've got — half an onion counts."
        value={ingredients}
        onChange={(e) => setIngredients(e.target.value)}
        rows={3}
        disabled={disabled}
      />

      <div className="input-row">
        <label className="input-field">
          <span>Servings</span>
          <input
            type="number"
            min={1}
            max={24}
            value={servings}
            onChange={(e) => setServings(Number(e.target.value) || 1)}
            disabled={disabled}
          />
        </label>
        <label className="input-field input-field--wide">
          <span>Dietary note (optional)</span>
          <input
            type="text"
            placeholder="vegetarian, no dairy, nut-free…"
            value={dietary}
            onChange={(e) => setDietary(e.target.value)}
            disabled={disabled}
          />
        </label>
      </div>

      <div className="input-examples">
        {EXAMPLES.map((ex) => (
          <button
            type="button"
            key={ex}
            className="chip-button"
            disabled={disabled}
            onClick={() => setIngredients(ex)}
          >
            {ex}
          </button>
        ))}
      </div>

      <button type="submit" className="primary-button" disabled={disabled || !ingredients.trim()}>
        {disabled ? "Cooking up ideas…" : "Get a recipe"}
      </button>

      {devMode && (
        <div className="dev-row" title="Demo-only controls for exercising error states">
          <span>Simulate:</span>
          {["malformed", "empty", "error", "slow"].map((kind) => (
            <button
              type="button"
              key={kind}
              className="chip-button chip-button--muted"
              onClick={(e) => handleSubmit(e, kind)}
              disabled={disabled}
            >
              {kind}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
