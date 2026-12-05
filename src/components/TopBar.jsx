import { NavLink, Link } from 'react-router-dom'
import { Bell, Plus } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import './nav.css'

export function TopBar() {
  const { user } = useAuth()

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
            Chats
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
              aria-label="Notifications"
            >
              <Bell size={20} strokeWidth={2} aria-hidden="true" />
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
