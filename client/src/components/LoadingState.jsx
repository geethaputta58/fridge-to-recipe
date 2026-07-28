export default function LoadingState() {
  return (
    <div className="state-panel state-panel--loading" role="status" aria-live="polite">
      <div className="whisk" aria-hidden="true">
        <svg viewBox="0 0 60 60" width="48" height="48">
          <g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M30 6 C18 20, 18 34, 30 46 C42 34, 42 20, 30 6 Z" />
            <path d="M30 6 C26 20, 26 34, 30 46" />
            <path d="M30 6 C34 20, 34 34, 30 46" />
            <line x1="30" y1="46" x2="30" y2="56" />
          </g>
        </svg>
      </div>
      <p>Turning that into a recipe…</p>
    </div>
  );
}
