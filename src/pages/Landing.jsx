import { Link } from 'react-router-dom'

export function Landing() {
  return (
    <main className="container" style={{ paddingBlock: '32px' }}>
      <h1>Give your stuff a second semester.</h1>
      <p style={{ marginTop: '12px' }}>Buy, sell, and share with fellow students.</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '24px' }}>
        <Link to="/login" className="btn btn-primary">
          Continue with Google
        </Link>
        <Link to="/home" className="btn btn-secondary">
          Browse items
        </Link>
      </div>
      <footer style={{ marginTop: '40px', display: 'flex', gap: '16px' }}>
        <Link to="/rules">Rules</Link>
        <Link to="/privacy">Privacy</Link>
      </footer>
    </main>
  )
}
