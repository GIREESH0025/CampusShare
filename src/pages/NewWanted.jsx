import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { Field } from '../components/Field.jsx'
import { CATEGORIES } from '../config/items.js'
import { useAuth } from '../context/AuthContext.jsx'
import { createWantedPost } from '../lib/wantedApi.js'

export function NewWanted() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [neededBy, setNeededBy] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  function validate() {
    const next = {}
    if (title.trim().length < 2 || title.trim().length > 120) {
      next.title = 'Enter what you need (2 to 120 characters).'
    }
    if (!CATEGORIES.includes(category)) {
      next.category = 'Choose a category.'
    }
    if (note.length > 1000) {
      next.note = 'Note must stay under 1000 characters.'
    }
    return next
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSaving(true)
    try {
      await createWantedPost({
        userId: user?.id,
        title,
        category,
        neededBy,
        note,
      })
      navigate('/wanted', { replace: true })
    } catch (err) {
      setSubmitError(err.message || 'Could not post request.')
      setSaving(false)
    }
  }

  return (
    <section className="container item-form-page">
      <div className="item-form-card">
        <h1 className="item-form-title">Post what you need</h1>

        <form className="item-form" onSubmit={handleSubmit} noValidate>
          {submitError ? (
            <p className="item-form-error" role="alert">
              {submitError}
            </p>
          ) : null}

          <Field
            label="Item needed"
            type="text"
            placeholder="Lab coat size M or Engineering Graphics drafter"
            value={title}
            error={errors.title}
            disabled={saving}
            onChange={(event) => setTitle(event.target.value)}
          />

          <div className="item-form-row">
            <Field label="Category" error={errors.category}>
              {({ id, className, ...ariaProps }) => (
                <select
                  id={id}
                  className={className}
                  value={category}
                  disabled={saving}
                  onChange={(event) => setCategory(event.target.value)}
                  {...ariaProps}
                >
                  <option value="">Select category</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}
            </Field>

            <Field
              label="Needed by (optional)"
              type="date"
              value={neededBy}
              disabled={saving}
              onChange={(event) => setNeededBy(event.target.value)}
            />
          </div>

          <Field
            label="Note (optional)"
            as="textarea"
            placeholder="Budget range or preferred meetup spot"
            value={note}
            error={errors.note}
            disabled={saving}
            onChange={(event) => setNote(event.target.value)}
          />

          <div className="item-form-actions">
            <Button
              variant="secondary"
              disabled={saving}
              onClick={() => navigate('/wanted')}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Posting...' : 'Post request'}
            </Button>
          </div>
        </form>
      </div>
    </section>
  )
}
