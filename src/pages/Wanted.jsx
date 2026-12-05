import { ClipboardList } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState.jsx'

export function Wanted() {
  return (
    <section className="container" style={{ paddingBlock: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' }}>
        <h1 style={{ fontSize: 'var(--text-2xl)' }}>Wanted</h1>
        <Link to="/wanted/new" className="btn btn-primary">
          I need...
        </Link>
      </div>
      <EmptyState
        icon={ClipboardList}
        title="No wanted posts yet"
        body="Requests from fellow students will appear here."
      />
    </section>
  )
}
