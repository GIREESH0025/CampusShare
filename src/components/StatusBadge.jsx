import './Badges.css'

const LABELS = {
  available: 'Available',
  reserved: 'Reserved',
  taken: 'Taken',
  hidden: 'Hidden',
  removed: 'Removed',
}

export function StatusBadge({ status, showAvailable = false }) {
  if (!status) return null
  if (status === 'available' && !showAvailable) return null

  const label = LABELS[status] || status
  return <span className={`badge badge-${status}`}>{label}</span>
}
