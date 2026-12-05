import { useRef } from 'react'

export function OtpCodeInput({
  value = '',
  onChange,
  disabled = false,
  hasError = false,
  label = '6-digit code',
}) {
  const inputRefs = useRef([])
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '')

  function updateAt(index, nextDigit) {
    const chars = digits.slice()
    chars[index] = nextDigit
    onChange(chars.join('').slice(0, 6))
  }

  function handleChange(index, event) {
    const raw = event.target.value.replace(/\D/g, '')
    if (!raw) {
      updateAt(index, '')
      return
    }

    if (raw.length > 1) {
      const pasted = raw.slice(0, 6)
      onChange(pasted)
      const nextIndex = Math.min(pasted.length, 5)
      inputRefs.current[nextIndex]?.focus()
      return
    }

    updateAt(index, raw)
    if (index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  function handleKeyDown(index, event) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  function handlePaste(event) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    event.preventDefault()
    onChange(pasted)
    const nextIndex = Math.min(pasted.length, 5)
    inputRefs.current[nextIndex]?.focus()
  }

  return (
    <fieldset className="login-otp-fieldset">
      <legend className="login-otp-legend">{label}</legend>
      <div className="otp-grid">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={`Digit ${index + 1}`}
            maxLength={1}
            value={digit}
            disabled={disabled}
            className={`otp-box ${hasError ? 'otp-box-error' : ''}`}
            onChange={(event) => handleChange(index, event)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={handlePaste}
          />
        ))}
      </div>
    </fieldset>
  )
}
