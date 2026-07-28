export default function ServingsControl({ servings, onChange }) {
  return (
    <div className="servings-control">
      <span className="servings-control__label">Servings</span>
      <button
        type="button"
        aria-label="Decrease servings"
        onClick={() => onChange(Math.max(1, servings - 1))}
      >
        −
      </button>
      <span className="servings-control__value">{servings}</span>
      <button
        type="button"
        aria-label="Increase servings"
        onClick={() => onChange(Math.min(24, servings + 1))}
      >
        +
      </button>
    </div>
  );
}
