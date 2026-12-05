import './ui.css'

export function Chips({ options, value, onChange, wrap = false, label }) {
  return (
    <div
      className={`chips-row ${wrap ? 'chips-wrap' : ''}`}
      role="group"
      aria-label={label}
    >
      {options.map((option) => {
        const item = typeof option === 'string' ? { value: option, label: option } : option
        const active = item.value === value

        return (
          <button
            key={item.value}
            type="button"
            className={`chip ${active ? 'chip-active' : ''}`}
            aria-pressed={active}
            onClick={() => onChange(item.value)}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
