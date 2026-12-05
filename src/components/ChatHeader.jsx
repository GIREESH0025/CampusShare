import { ArrowLeft, ClipboardList, Flag, Package } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from './StatusBadge.jsx'
import { TypeBadge } from './TypeBadge.jsx'

export function ChatHeader({ otherUser, item, wantedPost, onReport }) {
  const thumb = item?.photos?.[0]

  return (
    <div className="chat-top">
      <div className="container chat-top-inner">
        <div className="chat-peer-row">
          <div className="chat-peer-left">
            <Link to="/chats" className="chat-back-btn" aria-label="Back to chats">
              <ArrowLeft size={20} aria-hidden="true" />
            </Link>
            <Link to={`/users/${otherUser?.id}`} className="chat-peer-link">
              {otherUser?.full_name || 'Student'}
            </Link>
          </div>
          {onReport ? (
            <button
              type="button"
              className="chat-back-btn"
              style={{ marginLeft: 0 }}
              aria-label="Report user from chat"
              onClick={onReport}
            >
              <Flag size={18} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <p className="chat-retention-note">
          Messages are deleted 7 days after the last message.
        </p>

        {item ? (
          <Link to={`/items/${item.id}`} className="chat-item-bar">
            <div className="chat-item-thumb">
              {thumb ? (
                <img src={thumb} alt={item.title} />
              ) : (
                <Package size={18} aria-hidden="true" />
              )}
            </div>
            <div className="chat-item-info">
              <span className="chat-item-title">{item.title}</span>
              <span className="chat-item-badges">
                <TypeBadge type={item.listing_type} price={item.price} />
                {item.status !== 'available' ? (
                  <StatusBadge status={item.status} />
                ) : null}
              </span>
            </div>
          </Link>
        ) : wantedPost ? (
          <Link to="/wanted" className="chat-item-bar">
            <div className="chat-item-thumb">
              <ClipboardList size={18} aria-hidden="true" />
            </div>
            <div className="chat-item-info">
              <span className="chat-item-title">Wanted: {wantedPost.title}</span>
              <span className="chat-item-badges">
                <span className="badge badge-free">{wantedPost.status}</span>
              </span>
            </div>
          </Link>
        ) : null}
      </div>
    </div>
  )
}
