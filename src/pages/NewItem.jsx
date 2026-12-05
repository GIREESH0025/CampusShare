import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ItemForm } from '../components/ItemForm.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { publishItem } from '../lib/itemsApi.js'

export function NewItem() {
  const { user, isConfigured } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [submitError, setSubmitError] = useState('')

  async function handleSubmit(payload) {
    setSubmitError('')
    if (!isConfigured || !user) {
      setSubmitError('Sign in with a connected Supabase project to publish listings.')
      return
    }

    setBusy(true)
    try {
      const created = await publishItem({ userId: user.id, payload })
      for (const photo of payload.photos) {
        if (!photo.isExisting && photo.previewUrl) {
          URL.revokeObjectURL(photo.previewUrl)
        }
      }
      navigate(`/items/${created.id}`, { replace: true })
    } catch (err) {
      setSubmitError(err.message || 'Could not publish listing.')
      setBusy(false)
    }
  }

  return (
    <section className="container item-form-page">
      <div className="item-form-card">
        <h1 className="item-form-title">List an item</h1>
        <ItemForm
          submitLabel="Publish item"
          busy={busy}
          submitError={submitError}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/home')}
        />
      </div>
    </section>
  )
}
