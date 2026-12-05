import { Link } from 'react-router-dom'
import { PublicHeader } from '../components/PublicHeader.jsx'
import { PublicFooter } from '../components/PublicFooter.jsx'

export function Login() {
  return (
    <div className="public-page">
      <PublicHeader />
      <main className="public-main static-section">
        <div className="container">
          <div className="static-wrap">
            <section className="static-card">
              <h1>Sign in</h1>
              <p className="field-hint">
                Sign in with Google or an email code to view full item details, chat,
                or post a listing.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <Link to="/home" className="btn btn-secondary">
                  Browse items first
                </Link>
              </div>
            </section>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  )
}
