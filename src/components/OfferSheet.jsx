import { useEffect, useState } from 'react'
import { BottomSheet } from './BottomSheet.jsx'
import { Button } from './Button.jsx'
import { Field } from './Field.jsx'

export function OfferSheet({
  open,
  mode = 'offer', // 'offer' | 'counter'
  listingType = 'sell',
  initialAmount = '',
  busy = false,
  onClose,
  onSubmit,
}) {
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setAmount(initialAmount ? String(initialAmount) : '')
    setNote('')
    setError('')
  }, [open, initialAmount])

  const title =
    mode === 'counter'
      ? listingType === 'swap'
        ? 'Counter swap'
        : 'Counter offer'
      : listingType === 'free'
        ? 'Request item'
        : listingType === 'swap'
          ? 'Propose swap'
          : 'Make an offer'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (listingType === 'sell') {
      const num = Number(amount)
      if (!Number.isInteger(num) || num <= 0) {
        setError('Enter a whole rupee amount above 0.')
        return
      }
      await onSubmit({ amount: num, note: note.trim() || null })
      return
    }

    if (listingType === 'swap') {
      if (note.trim().length < 2) {
        setError('Describe what you want to swap.')
        return
      }
      await onSubmit({ amount: null, note: note.trim() })
      return
    }

    await onSubmit({ amount: null, note: note.trim() || null })
  }

  return (
    <BottomSheet open={open} title={title} onClose={onClose}>
      <form className="filter-sheet-form" onSubmit={handleSubmit} noValidate>
        {error ? (
          <p className="item-form-error" role="alert">
            {error}
          </p>
        ) : null}

        {listingType === 'sell' ? (
          <Field
            label="Offer amount (₹)"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            placeholder="150"
            value={amount}
            disabled={busy}
            onChange={(event) => setAmount(event.target.value)}
          />
        ) : null}

        <Field
          label={listingType === 'swap' ? 'What you offer to swap' : 'Note (optional)'}
          as="textarea"
          placeholder={
            listingType === 'swap'
              ? 'Lab coat size M or engineering drawing kit'
              : 'Can meet near the library after 4 pm'
          }
          value={note}
          disabled={busy}
          onChange={(event) => setNote(event.target.value)}
        />

        <div className="filter-sheet-actions">
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? 'Sending...' : 'Send'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  )
}
