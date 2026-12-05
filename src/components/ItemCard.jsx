import { Package } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from './StatusBadge.jsx'
import { TypeBadge } from './TypeBadge.jsx'
import './ItemCard.css'

export function ItemCard({ item, showStatus = true }) {
  const coverUrl = item.photos?.[0] || ''

  return (
    <Link to={`/items/${item.id}`} className="item-card">
      <div className="item-card-media">
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={item.title}
            loading="lazy"
            className="item-card-img"
          />
        ) : (
          <div className="item-card-placeholder" aria-hidden="true">
            <Package size={24} />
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
        <div className="item-card-meta">
          <TypeBadge type={item.listing_type} price={item.price} />
          <span className="item-card-condition">{item.condition}</span>
        </div>
      </div>
    </Link>
  )
}
