import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, ChevronRight, MapPin, Star } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { ConfirmDialog } from '../components/ConfirmDialog.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { ItemDetailActions } from '../components/ItemDetailActions.jsx'
import { PhotoGallery } from '../components/PhotoGallery.jsx'
import { Spinner } from '../components/Spinner.jsx'
import { StatusBadge } from '../components/StatusBadge.jsx'
import { Toast } from '../components/Toast.jsx'
import { TypeBadge } from '../components/TypeBadge.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import {
  deleteItemListing,
  fetchItemById,
  setItemVisibility,
} from '../lib/itemsApi.js'
import { startConversation } from '../lib/chatApi.js'
import './ItemDetail.css'

export function ItemDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [item, setItem] = useState(null)
  const [owner, setOwner] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [ownerBusy, setOwnerBusy] = useState(false)
  const [chatBusy, setChatBusy] = useState(false)

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchItemById(id)
      setItem(result?.item || null)
      setOwner(result?.owner || null)
    } catch (err) {
      setError(err.message || 'Could not load item details.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  async function handleToggleHide() {
    if (!item || !user) return
    const nextStatus = item.status === 'hidden' ? 'available' : 'hidden'
    setOwnerBusy(true)
    try {
      const updated = await setItemVisibility({
        userId: user.id,
        itemId: item.id,
        nextStatus,
      })
      setItem(updated)
      setToast({
        type: 'success',
        message: nextStatus === 'hidden' ? 'Item hidden.' : 'Item is visible again.',
      })
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Could not update status.' })
    } finally {
      setOwnerBusy(false)
    }
  }

  async function handleDelete() {
    if (!item || !user) return
    setOwnerBusy(true)
    try {
      await deleteItemListing({ userId: user.id, item })
      navigate('/me', { replace: true })
    } catch (err) {
      setOwnerBusy(false)
      setConfirmDelete(false)
      setToast({ type: 'error', message: err.message || 'Could not delete listing.' })
    }
  }

  async function handleStartChat() {
    if (!item || chatBusy) return
    setChatBusy(true)
    try {
      const conversationId = await startConversation(item.id)
      navigate(`/chats/${conversationId}`)
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Could not open chat.' })
      setChatBusy(false)
    }
  }

  if (loading) return <Spinner centered label="Loading item details" />

  if (error) {
    return (
      <section className="container detail-page">
        <EmptyState
          title="Could not load item"
          body={error}
          action={
            <Button variant="primary" onClick={loadDetail}>
              Retry
            </Button>
          }
        />
      </section>
    )
  }

  if (!item) {
    return (
      <section className="container detail-page">
        <EmptyState
          title="Item not found"
          body="This listing may have been removed or hidden."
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

  return (
    <section className="container detail-page">
      <Link to="/home" className="detail-back">
        <ArrowLeft size={18} aria-hidden="true" />
        <span>Back to items</span>
      </Link>

      <div className="detail-layout">
        <PhotoGallery photos={item.photos || []} title={item.title} />

        <div className="detail-main">
          <div className="detail-card">
            <div className="detail-badges">
              <TypeBadge type={item.listing_type} price={item.price} />
              <StatusBadge status={item.status} showAvailable />
            </div>

            <h1 className="detail-title">{item.title}</h1>
            <p className="detail-meta-line">
              {item.category} · {item.condition}
            </p>

            {item.listing_type === 'swap' && item.swap_wanted ? (
              <div>
                <p className="detail-section-label">Looking to swap for</p>
                <p>{item.swap_wanted}</p>
              </div>
            ) : null}

            {item.description ? (
              <div>
                <p className="detail-section-label">Details</p>
                <p className="detail-description">{item.description}</p>
              </div>
            ) : null}

            <div>
              <p className="detail-section-label">Preferred meetup point</p>
              <p className="detail-meetup">
                <MapPin size={16} aria-hidden="true" />
                <span>{item.meetup_point}</span>
              </p>
            </div>
          </div>

          {owner ? (
            <div className="detail-card">
              <Link to={`/users/${owner.id}`} className="detail-seller-link">
                <div>
                  <p className="detail-seller-name">{owner.full_name || 'Student'}</p>
                  <p className="detail-seller-meta">
                    {[owner.year, owner.department].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="detail-rating">
                    <Star size={16} aria-hidden="true" />
                    <span>
                      {owner.rating_count > 0
                        ? `${Number(owner.rating_avg).toFixed(1)} (${owner.rating_count})`
                        : 'New'}
                    </span>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" />
                </div>
              </Link>
            </div>
          ) : null}

          <ItemDetailActions
            item={item}
            isOwner={isOwner}
            ownerBusy={ownerBusy}
            chatBusy={chatBusy}
            onToggleHide={handleToggleHide}
            onOpenDelete={() => setConfirmDelete(true)}
            onStartChat={handleStartChat}
            onPlaceholder={(label) =>
              setToast({
                type: 'info',
                message: `${label} will be active once offers and reports are wired.`,
              })
            }
          />
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this listing?"
        message="This removes the item and its photos permanently."
        confirmLabel="Delete"
        destructive
        busy={ownerBusy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />

      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </section>
  )
}
