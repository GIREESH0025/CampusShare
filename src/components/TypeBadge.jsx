import './Badges.css'

export function TypeBadge({ type, price }) {
  if (type === 'free') {
    return <span className="badge badge-free">Free</span>
  }
  if (type === 'swap') {
    return <span className="badge badge-swap">Swap</span>
  }
  const label = price != null ? `₹${price}` : 'Sell'
  return <span className="badge badge-sell">{label}</span>
}
