import { Link } from 'react-router-dom'

export function Privacy() {
  return (
    <main className="container" style={{ paddingBlock: '32px' }}>
      <h1>Privacy and Terms</h1>
      <p style={{ marginTop: '12px' }}>Privacy page placeholder.</p>
      <p style={{ marginTop: '20px' }}>
        <Link to="/">Back to home</Link>
      </p>
    </main>
  )
}
