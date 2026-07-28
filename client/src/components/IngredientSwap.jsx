import { useState } from "react";

function formatAmount(amount) {
  if (amount === null) return "";
  const rounded = Math.round(amount * 100) / 100;
  return rounded % 1 === 0 ? String(rounded) : rounded.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

export default function IngredientSwap({ ingredient, scaledAmount, checked, onToggle }) {
  const [flipped, setFlipped] = useState(false);
  const hasSwap = Boolean(ingredient.swap);
  const amountLabel = [formatAmount(scaledAmount), ingredient.unit].filter(Boolean).join(" ");

  return (
    <li className={`ingredient-row ${checked ? "ingredient-row--checked" : ""}`}>
      <label className="ingredient-row__main">
        <input type="checkbox" checked={checked} onChange={onToggle} />
        <span className="ingredient-row__amount">{amountLabel}</span>
        <span className="ingredient-row__name">{ingredient.name}</span>
      </label>

      {hasSwap && (
        <button
          type="button"
          className={`swap-flip ${flipped ? "swap-flip--open" : ""}`}
          onClick={() => setFlipped((f) => !f)}
          aria-expanded={flipped}
        >
          {flipped ? (
            <span className="swap-flip__back">↺ {ingredient.swap}</span>
          ) : (
            <span className="swap-flip__front">swap</span>
          )}
        </button>
      )}
    </li>
  );
}
