import { Eye, EyeOff, Flag, MessageSquare, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from './Button.jsx'

const PRIMARY_ACTION_LABEL = {
  sell: 'Make an offer',
  free: 'Request item',
  swap: 'Propose swap',
}

export function ItemDetailActions({
  item,
  isOwner,
  isReservedBuyer = false,
  ownerBusy,
  chatBusy = false,
  onToggleHide,
  onOpenDelete,
  onMarkTaken,
  onCancelReservation,
  onStartChat,
  onOpenOffer,
  onPlaceholder,
}) {
  const canOffer = item.status === 'available'
  const canOwnerEdit = item.status === 'available' || item.status === 'hidden'
  const primaryLabel = PRIMARY_ACTION_LABEL[item.listing_type] || 'Make an offer'

  if (isOwner) {
    return (
      <div className="detail-card">
        <p className="detail-section-label">Manage listing</p>
        <div className="detail-owner-actions">
          {canOwnerEdit ? (
            <Link to={`/items/${item.id}/edit`} className="btn btn-secondary">
              <Pencil size={16} aria-hidden="true" />
              <span>Edit</span>
            </Link>
          ) : null}

          {canOwnerEdit ? (
            <Button
              variant="secondary"
              disabled={ownerBusy}
              onClick={onToggleHide}
            >
              {item.status === 'hidden' ? (
                <>
                  <Eye size={16} aria-hidden="true" />
                  <span>Unhide</span>
                </>
              ) : (
                <>
                  <EyeOff size={16} aria-hidden="true" />
                  <span>Hide</span>
                </>
              )}
            </Button>
          ) : null}

          {canOwnerEdit ? (
            <Button
              variant="danger"
              disabled={ownerBusy}
              onClick={onOpenDelete}
            >
              <Trash2 size={16} aria-hidden="true" />
              <span>Delete</span>
            </Button>
          ) : null}

          {item.status === 'reserved' ? (
            <>
              <Button variant="primary" disabled={ownerBusy} onClick={onMarkTaken}>
                Mark as taken
              </Button>
              <Button
                variant="secondary"
                disabled={ownerBusy}
                onClick={onCancelReservation}
              >
                Cancel reservation
              </Button>
            </>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="detail-card detail-desktop-actions">
        {!canOffer ? (
          <p className="detail-meta-line">
            {item.status === 'reserved'
              ? isReservedBuyer
                ? 'Reserved for you.'
                : 'This item is reserved for someone else.'
              : 'This item is no longer available.'}
          </p>
        ) : null}

        <div className="detail-action-row">
          {isReservedBuyer && item.status === 'reserved' ? (
            <>
              <Button
                variant="primary"
                disabled={chatBusy}
                onClick={onStartChat}
              >
                <MessageSquare size={18} aria-hidden="true" />
                <span>{chatBusy ? 'Opening...' : 'Open chat'}</span>
              </Button>
              <Button
                variant="secondary"
                disabled={ownerBusy}
                onClick={onCancelReservation}
              >
                Cancel reservation
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="primary"
                disabled={!canOffer || chatBusy}
                onClick={onOpenOffer}
              >
                {primaryLabel}
              </Button>
              <Button
                variant="secondary"
                disabled={!canOffer || chatBusy}
                onClick={onStartChat}
              >
                <MessageSquare size={18} aria-hidden="true" />
                <span>{chatBusy ? 'Opening...' : 'Chat'}</span>
              </Button>
            </>
          )}
        </div>

        <Button variant="ghost" onClick={() => onPlaceholder('Report')}>
          <Flag size={16} aria-hidden="true" />
          <span>Report listing</span>
        </Button>
      </div>

      <div className="detail-sticky-bar">
        <div className="detail-sticky-inner">
          {isReservedBuyer && item.status === 'reserved' ? (
            <>
              <Button
                variant="primary"
                className="detail-sticky-primary"
                disabled={chatBusy}
                onClick={onStartChat}
              >
                Open chat
              </Button>
              <Button
                variant="secondary"
                disabled={ownerBusy}
                onClick={onCancelReservation}
              >
                Cancel
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="primary"
                className="detail-sticky-primary"
                disabled={!canOffer || chatBusy}
                onClick={onOpenOffer}
              >
                {canOffer
                  ? primaryLabel
                  : item.status === 'reserved'
                    ? 'Reserved'
                    : 'Unavailable'}
              </Button>
              <Button
                variant="secondary"
                disabled={!canOffer || chatBusy}
                aria-label="Chat with owner"
                onClick={onStartChat}
              >
                <MessageSquare size={18} aria-hidden="true" />
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            aria-label="Report listing"
            onClick={() => onPlaceholder('Report')}
          >
            <Flag size={18} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </>
  )
}
