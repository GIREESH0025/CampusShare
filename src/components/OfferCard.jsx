import { Button } from './Button.jsx'
import './OfferCard.css'

const STATUS_LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Declined',
  countered: 'Countered',
  withdrawn: 'Withdrawn',
}

export function OfferCard({
  offer,
  listingType,
  isOwn,
  senderName,
  itemAvailable,
  busy = false,
  onAccept,
  onCounter,
  onReject,
}) {
  const isPending = offer.status === 'pending'
  const canRespond = isPending && itemAvailable && !isOwn
  const canWithdraw = isPending && itemAvailable && isOwn

  const headline =
    listingType === 'sell'
      ? `₹${offer.amount}`
      : listingType === 'free'
        ? 'Free item request'
        : 'Swap proposal'

  return (
    <div
      className={`offer-card ${isOwn ? 'offer-card-own' : 'offer-card-other'} ${
        isPending ? 'offer-card-pending' : ''
      }`}
    >
      <div className="offer-card-top">
        <span className="offer-card-label">
          {isOwn ? 'You' : senderName}
        </span>
        <span
          className={`offer-card-status offer-card-status-${offer.status}`}
        >
          {STATUS_LABELS[offer.status] || offer.status}
        </span>
      </div>

      <p className="offer-card-amount">{headline}</p>

      {offer.note ? <p className="offer-card-note">{offer.note}</p> : null}

      {canRespond ? (
        <div className="offer-card-actions">
          <Button variant="primary" disabled={busy} onClick={() => onAccept(offer)}>
            Accept
          </Button>
          {listingType !== 'free' ? (
            <Button variant="secondary" disabled={busy} onClick={() => onCounter(offer)}>
              Counter
            </Button>
          ) : null}
          <Button variant="ghost" disabled={busy} onClick={() => onReject(offer)}>
            Reject
          </Button>
        </div>
      ) : canWithdraw ? (
        <div className="offer-card-actions">
          <Button variant="secondary" disabled={busy} onClick={() => onReject(offer)}>
            Withdraw
          </Button>
        </div>
      ) : null}
    </div>
  )
}
