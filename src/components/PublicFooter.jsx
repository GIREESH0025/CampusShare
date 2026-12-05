import { Link } from 'react-router-dom'
import './public.css'

export function PublicFooter() {
  return (
    <footer className="public-footer">
      <div className="container public-footer-inner">
        <nav className="public-footer-links" aria-label="Footer links">
          <Link to="/rules" className="public-footer-link">
            Rules
          </Link>
          <Link to="/privacy" className="public-footer-link">
            Privacy
          </Link>
        </nav>
        <p className="public-footer-note">Made by students, for students.</p>
      </div>
    </footer>
  )
}
