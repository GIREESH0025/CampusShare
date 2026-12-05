import { Link } from 'react-router-dom'

export function Login() {
  return (
    <main className="container" style={{ paddingBlock: '32px' }}>
      <h1>Sign in</h1>
      <p style={{ marginTop: '8px', color: 'var(--midnight-70)' }}>
        Login page placeholder.
      </p>
      <div style={{ marginTop: '20px' }}>
        <Link to="/" className="btn btn-secondary">
          Back to home
        </Link>
      </div>
    </main>
  )
}
