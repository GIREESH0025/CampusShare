import { useEffect, useState } from 'react'
import { BottomSheet } from './BottomSheet.jsx'
import { Button } from './Button.jsx'
import { Chips } from './Chips.jsx'
import { Field } from './Field.jsx'
import { REPORT_REASONS, submitReport } from '../lib/reportsApi.js'

export function ReportSheet({
  open,
  targetType,
  targetId,
  conversationId = null,
  onClose,
  onSubmitted,
}) {
  const [reason, setReason] = useState(REPORT_REASONS[0])
  const [details, setDetails] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setReason(REPORT_REASONS[0])
    setDetails('')
    setError('')
  }, [open])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      await submitReport({
        targetType,
        targetId,
        reason,
        details: details.trim(),
        conversationId,
      })
      onSubmitted?.()
      onClose()
    } catch (err) {
      setError(err.message || 'Could not send report.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <BottomSheet open={open} title="Report" onClose={onClose}>
      <form className="filter-sheet-form" onSubmit={handleSubmit} noValidate>
        {conversationId ? (
          <p className="field-hint">
            The last 50 messages from this chat will be attached for admin review.
          </p>
        ) : null}

        {error ? (
          <p className="item-form-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="field">
          <span className="field-label">Reason</span>
          <Chips
            label="Report reason"
            options={REPORT_REASONS}
            value={reason}
            wrap
            onChange={setReason}
          />
        </div>

        <Field
          label="Details (optional)"
          as="textarea"
          maxLength={1000}
          placeholder="Add any context that helps an admin review this."
          value={details}
          disabled={saving}
          onChange={(event) => setDetails(event.target.value)}
        />

        <div className="filter-sheet-actions">
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" disabled={saving}>
            {saving ? 'Sending...' : 'Submit report'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  )
}
