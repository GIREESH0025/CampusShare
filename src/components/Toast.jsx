import { useEffect } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import './ui.css'

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

export function Toast({ message, type = 'info', onClose, duration = 4000 }) {
  useEffect(() => {
    if (!message || !duration) return
    const timer = setTimeout(() => {
      onClose?.()
    }, duration)
    return () => clearTimeout(timer)
  }, [message, duration, onClose])

  if (!message) return null

  const Icon = ICONS[type] || Info

  return (
    <div
      className={`toast ${type === 'error' ? 'toast-error' : ''}`}
      role={type === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <div className="toast-content">
        <Icon size={18} strokeWidth={2} aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onClose ? (
        <button
          type="button"
          className="toast-close"
          onClick={onClose}
          aria-label="Dismiss notification"
        >
          <X size={18} />
        </button>
      ) : null}
    </div>
  )
}
