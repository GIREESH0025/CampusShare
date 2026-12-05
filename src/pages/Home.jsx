import { EmptyState } from '../components/EmptyState.jsx'
import { Package } from 'lucide-react'

export function Home() {
  return (
    <section className="container" style={{ paddingBlock: '20px' }}>
      <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: '16px' }}>Home</h1>
      <EmptyState
        icon={Package}
        title="No items yet"
        body="Listings will appear here once Phase 3 is built."
      />
    </section>
  )
}
