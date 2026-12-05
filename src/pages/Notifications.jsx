import { Bell } from 'lucide-react'
import { EmptyState } from '../components/EmptyState.jsx'

export function Notifications() {
  return (
    <section className="container" style={{ paddingBlock: '20px' }}>
      <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: '16px' }}>Notifications</h1>
      <EmptyState
        icon={Bell}
        title="No notifications yet"
        body="Updates on offers, deals, and reports will appear here."
      />
    </section>
  )
}
