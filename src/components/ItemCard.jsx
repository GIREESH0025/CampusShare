import {
  BookOpen,
  Calculator,
  Dumbbell,
  Lamp,
  Laptop,
  NotebookPen,
  Package,
  PencilRuler,
  Shirt,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from './StatusBadge.jsx'
import { TypeBadge } from './TypeBadge.jsx'
import './ItemCard.css'

const CATEGORY_META = {
  Books: { Icon: BookOpen, tone: 'books' },
  Calculators: { Icon: Calculator, tone: 'calculators' },
  'Lab coats and uniforms': { Icon: Shirt, tone: 'lab' },
  'Records and notes': { Icon: NotebookPen, tone: 'records' },
  'Stationery and drafters': { Icon: PencilRuler, tone: 'stationery' },
  Electronics: { Icon: Laptop, tone: 'electronics' },
  'Hostel essentials': { Icon: Lamp, tone: 'hostel' },
  Sports: { Icon: Dumbbell, tone: 'sports' },
  Other: { Icon: Package, tone: 'other' },
}

function formatTimeAgo(dateStr) {
  if (!dateStr) return ''
  const diffMs = Date.now() - new Date(dateStr).getTime()
  if (Number.isNaN(diffMs) || diffMs < 60000) return 'just now'
  const mins = Math.floor(diffMs / 60000)
  if (mins < 60) return mins === 1 ? '1 min ago' : `${mins} mins ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return hours === 1 ? '1 hr ago' : `${hours} hrs ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return days === 1 ? '1 day ago' : `${days} days ago`
  const months = Math.floor(days / 30)
  return months === 1 ? '1 month ago' : `${months} months ago`
}

export function ItemCard({ item, showStatus = true }) {
  const coverUrl = item.photos?.[0] || ''
  const { Icon: CategoryIcon, tone } =
    CATEGORY_META[item.category] || CATEGORY_META.Other
  const postedAgo = formatTimeAgo(item.created_at)
  const ownerYear = item.owner_year || item.owner?.year || ''
  const subMeta = [postedAgo, ownerYear].filter(Boolean).join(' · ')

  return (
    <Link to={`/items/${item.id}`} className="item-card">
      <div
        className={`item-card-media ${coverUrl ? '' : 'item-card-media-empty'}`}
      >
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={item.title}
            loading="lazy"
            className="item-card-img"
          />
        ) : (
          <div
            className={`item-card-placeholder item-card-tone-${tone}`}
            aria-hidden="true"
          >
            <CategoryIcon size={26} strokeWidth={1.75} />
          </div>
        )}
        {showStatus && item.status !== 'available' ? (
          <div className="item-card-status">
            <StatusBadge status={item.status} />
          </div>
        ) : null}
      </div>

      <div className="item-card-body">
        <h2 className="item-card-title">{item.title}</h2>
        {subMeta ? <p className="item-card-submeta">{subMeta}</p> : null}
        <div className="item-card-meta">
          {item.listing_type === 'sell' && item.price != null ? (
            <span className="item-card-price">{`₹${item.price}`}</span>
          ) : (
            <TypeBadge type={item.listing_type} price={item.price} />
          )}
          <span className="item-card-condition">{item.condition}</span>
        </div>
      </div>
    </Link>
  )
}
