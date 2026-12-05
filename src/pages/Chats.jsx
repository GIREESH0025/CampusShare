import { MessageSquare } from 'lucide-react'
import { EmptyState } from '../components/EmptyState.jsx'

export function Chats() {
  return (
    <section className="container" style={{ paddingBlock: '20px' }}>
      <h1 style={{ fontSize: 'var(--text-2xl)', marginBottom: '16px' }}>Chats</h1>
      <EmptyState
        icon={MessageSquare}
        title="No messages yet"
        body="Conversations with other students will appear here."
      />
    </section>
  )
}
