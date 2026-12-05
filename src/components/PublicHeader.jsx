import { Link } from 'react-router-dom'
import './public.css'

export function PublicHeader() {
  return (
    <header className="public-header">
      <div className="container public-header-inner">
        <Link to="/" className="public-logo">
          CampusShare
        </Link>
        <nav className="public-header-actions" aria-label="Public navigation">
          <Link to="/home" className="public-header-textlink">
            Browse
          </Link>
          <Link to="/login" className="public-header-link">
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  )
}
