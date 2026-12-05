import { useParams } from 'react-router-dom'

export function EditItem() {
  const { id } = useParams()
  return (
    <section className="container" style={{ paddingBlock: '20px' }}>
      <h1 style={{ fontSize: 'var(--text-2xl)' }}>Edit item</h1>
      <p style={{ marginTop: '8px', color: 'var(--midnight-70)' }}>
        Edit item {id} placeholder.
      </p>
    </section>
  )
}
