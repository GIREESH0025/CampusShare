import { NavLink, Link } from 'react-router-dom'
import { Bell, Plus } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useUnread } from '../context/UnreadContext.jsx'
import './nav.css'

export function TopBar() {
  const { user } = useAuth()
  const { hasUnreadChats, unreadNotifCount } = useUnread()

  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Link to="/home" className="topbar-logo">
          CampusShare
        </Link>

        <nav className="topbar-desktop-nav" aria-label="Main navigation">
          <NavLink to="/home" className="topbar-nav-link">
            Home
          </NavLink>
          <NavLink to="/wanted" className="topbar-nav-link">
            Wanted
          </NavLink>
          <NavLink to="/items/new" className="topbar-nav-link topbar-nav-sell">
            <Plus size={18} aria-hidden="true" />
            <span>Sell</span>
          </NavLink>
          <NavLink to="/chats" className="topbar-nav-link">
            <span>Chats</span>
            {hasUnreadChats ? (
              <span className="nav-unread-dot" aria-label="Unread messages" />
            ) : null}
          </NavLink>
          <NavLink to="/me" className="topbar-nav-link">
            Me
          </NavLink>
        </nav>

        <div className="topbar-actions">
          {user ? (
            <NavLink
              to="/notifications"
              className="topbar-bell"
              aria-label={
                unreadNotifCount > 0
                  ? `Notifications (${unreadNotifCount} unread)`
                  : 'Notifications'
              }
            >
              <Bell size={20} strokeWidth={2} aria-hidden="true" />
              {unreadNotifCount > 0 ? (
                <span className="topbar-bell-count" aria-hidden="true">
                  {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                </span>
              ) : null}
            </NavLink>
          ) : (
            <Link to="/login" className="topbar-signin">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
