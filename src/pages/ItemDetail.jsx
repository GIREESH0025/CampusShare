import { useParams } from 'react-router-dom'

export function ItemDetail() {
  const { id } = useParams()
  return (
    <section className="container" style={{ paddingBlock: '20px' }}>
      <h1 style={{ fontSize: 'var(--text-2xl)' }}>Item details</h1>
      <p style={{ marginTop: '8px', color: 'var(--midnight-70)' }}>
        Item {id} placeholder.
      </p>
    </section>
  )
}
