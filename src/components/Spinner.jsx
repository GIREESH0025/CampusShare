import './ui.css'

export function Spinner({ label = 'Loading', centered = false }) {
  return (
    <div
      className={`spinner-wrap ${centered ? 'spinner-center' : ''}`}
      role="status"
      aria-live="polite"
    >
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  )
}
