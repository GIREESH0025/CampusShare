import { NavLink } from 'react-router-dom'
import { ClipboardList, Home, MessageSquare, Plus, User } from 'lucide-react'
import { useUnread } from '../context/UnreadContext.jsx'
import './nav.css'

export function BottomNav() {
  const { hasUnreadChats } = useUnread()
  return (
    <nav className="bottom-nav" aria-label="Primary navigation">
      <div className="bottom-nav-list">
        <NavLink to="/home" className="bottom-nav-link">
          <Home size={20} strokeWidth={2} aria-hidden="true" />
          <span>Home</span>
        </NavLink>

        <NavLink to="/wanted" className="bottom-nav-link">
          <ClipboardList size={20} strokeWidth={2} aria-hidden="true" />
          <span>Wanted</span>
        </NavLink>

        <NavLink to="/items/new" className="bottom-nav-sell">
          <Plus size={20} strokeWidth={2.5} aria-hidden="true" />
          <span>Sell</span>
        </NavLink>

        <NavLink to="/chats" className="bottom-nav-link">
          <span className="nav-icon-wrap">
            <MessageSquare size={20} strokeWidth={2} aria-hidden="true" />
            {hasUnreadChats ? (
              <span className="nav-unread-dot nav-unread-dot-corner" aria-label="Unread messages" />
            ) : null}
          </span>
          <span>Chats</span>
        </NavLink>

        <NavLink to="/me" className="bottom-nav-link">
          <User size={20} strokeWidth={2} aria-hidden="true" />
          <span>Me</span>
        </NavLink>
      </div>
    </nav>
  )
}
