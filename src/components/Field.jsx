import { useId } from 'react'
import './ui.css'

export function Field({
  label,
  error,
  hint,
  id: providedId,
  as = 'input',
  className = '',
  children,
  ...props
}) {
  const generatedId = useId()
  const id = providedId || generatedId
  const errorId = error ? `${id}-error` : undefined

  const baseClass =
    as === 'textarea'
      ? 'field-textarea'
      : as === 'select'
        ? 'field-select'
        : 'field-input'

  const controlClass = [baseClass, error ? 'field-input-error' : '', className]
    .filter(Boolean)
    .join(' ')

  const Control = as

  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>

      {children ? (
        children({ id, className: controlClass, 'aria-invalid': Boolean(error), 'aria-describedby': errorId })
      ) : (
        <Control
          id={id}
          className={controlClass}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          {...props}
        />
      )}

      {hint && !error ? <p className="field-hint">{hint}</p> : null}
      {error ? (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
