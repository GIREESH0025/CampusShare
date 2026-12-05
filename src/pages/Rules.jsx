import { Link } from 'react-router-dom'

export function Rules() {
  return (
    <main className="container" style={{ paddingBlock: '32px' }}>
      <h1>Rules</h1>
      <p style={{ marginTop: '12px' }}>Rules page placeholder.</p>
      <p style={{ marginTop: '20px' }}>
        <Link to="/">Back to home</Link>
      </p>
    </main>
  )
}
