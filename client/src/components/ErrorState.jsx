export default function ErrorState({ message, onRetry }) {
  return (
    <div className="state-panel state-panel--error" role="alert">
      <p className="state-panel__title">The recipe didn&rsquo;t come out right.</p>
      <p className="state-panel__body">{message}</p>
      <button type="button" className="primary-button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
