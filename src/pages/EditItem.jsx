import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { ItemForm } from '../components/ItemForm.jsx'
import { Spinner } from '../components/Spinner.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { fetchItemById, updateItemListing } from '../lib/itemsApi.js'

export function EditItem() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const loadItem = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const result = await fetchItemById(id)
      setItem(result?.item || null)
    } catch (err) {
      setLoadError(err.message || 'Could not load listing.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadItem()
  }, [loadItem])

  async function handleSubmit(payload) {
    if (!item || !user) return
    setSubmitError('')
    setSaving(true)
    try {
      await updateItemListing({
        userId: user.id,
        itemId: item.id,
        payload,
        previousPhotos: item.photos || [],
      })
      for (const photo of payload.photos) {
        if (!photo.isExisting && photo.previewUrl) {
          URL.revokeObjectURL(photo.previewUrl)
        }
      }
      navigate(`/items/${item.id}`, { replace: true })
    } catch (err) {
      setSubmitError(err.message || 'Could not save changes.')
      setSaving(false)
    }
  }

  if (loading) return <Spinner centered label="Loading listing" />

  if (loadError) {
    return (
      <section className="container item-form-page">
        <EmptyState
          title="Could not load listing"
          body={loadError}
          action={
            <Button variant="primary" onClick={loadItem}>
              Retry
            </Button>
          }
        />
      </section>
    )
  }

  if (!item) {
    return (
      <section className="container item-form-page">
        <EmptyState
          title="Item not found"
          body="This listing may have been removed."
          action={
            <Link to="/home" className="btn btn-primary">
              Back to items
            </Link>
          }
        />
      </section>
    )
  }

  const isOwner = user?.id === item.owner_id
  const canEdit = item.status === 'available' || item.status === 'hidden'

  if (!isOwner || !canEdit) {
    return (
      <section className="container item-form-page">
        <EmptyState
          title="Cannot edit this listing"
          body={
            !isOwner
              ? 'Only the owner can edit this item.'
              : 'Reserved or taken items cannot be edited.'
          }
          action={
            <Link to={`/items/${item.id}`} className="btn btn-primary">
              Back to item
            </Link>
          }
        />
      </section>
    )
  }

  const initialValues = {
    ...item,
    photos: (item.photos || []).map((url, index) => ({
      id: `${index}-${url}`,
      previewUrl: url,
      isExisting: true,
    })),
  }

  return (
    <section className="container item-form-page">
      <div className="item-form-card">
        <h1 className="item-form-title">Edit item</h1>
        <ItemForm
          initialValues={initialValues}
          submitLabel="Save changes"
          busy={saving}
          submitError={submitError}
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/items/${item.id}`)}
        />
      </div>
    </section>
  )
}
