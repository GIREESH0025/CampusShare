import { useEffect, useState } from 'react'
import { BottomSheet } from './BottomSheet.jsx'
import { Button } from './Button.jsx'
import { Field } from './Field.jsx'
import { StarRating } from './StarRating.jsx'
import { submitReview } from '../lib/reviewsApi.js'

export function ReviewSheet({ open, itemId, itemTitle, onClose, onSubmitted }) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setRating(5)
    setComment('')
    setError('')
  }, [open])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (rating < 1 || rating > 5) {
      setError('Select 1 to 5 stars.')
      return
    }

    setSaving(true)
    try {
      await submitReview({ itemId, rating, comment: comment.trim() })
      await onSubmitted?.()
      onClose()
    } catch (err) {
      setError(err.message || 'Could not submit rating.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <BottomSheet open={open} title="Rate this deal" onClose={onClose}>
      <form className="filter-sheet-form" onSubmit={handleSubmit} noValidate>
        {itemTitle ? (
          <p className="detail-meta-line">Handover: {itemTitle}</p>
        ) : null}

        {error ? (
          <p className="item-form-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="field">
          <span className="field-label">Stars</span>
          <StarRating value={rating} onChange={setRating} label="Stars" />
        </div>

        <Field
          label="Comment (optional)"
          as="textarea"
          maxLength={500}
          placeholder="On time at the library, item was in good condition"
          value={comment}
          disabled={saving}
          onChange={(event) => setComment(event.target.value)}
        />

        <div className="filter-sheet-actions">
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? 'Saving...' : 'Submit rating'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  )
}
