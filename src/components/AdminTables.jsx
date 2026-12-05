import { Link } from 'react-router-dom'
import { Button } from './Button.jsx'
import { EmptyState } from './EmptyState.jsx'

export function AdminListingsTable({ items, busy, onRemoveItem }) {
  if (!items.length) {
    return <EmptyState title="No listings yet" body="Items will appear here." />
  }

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Type</th>
            <th>Price</th>
            <th>Status</th>
            <th>Owner</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <Link to={`/items/${item.id}`}>{item.title}</Link>
              </td>
              <td>{item.listing_type}</td>
              <td>{item.price != null ? `₹${item.price}` : '—'}</td>
              <td>{item.status}</td>
              <td>{item.owner_name}</td>
              <td>
                {item.status !== 'removed' ? (
                  <Button
                    variant="danger"
                    disabled={busy}
                    onClick={() => onRemoveItem(item)}
                  >
                    Remove
                  </Button>
                ) : (
                  <span className="admin-muted">Removed</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function AdminUsersTable({
  users,
  currentUserId,
  busy,
  onWarnUser,
  onToggleBlock,
}) {
  if (!users.length) {
    return <EmptyState title="No students yet" body="Users will appear here." />
  }

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Year & Dept</th>
            <th>Rating</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const isSelf = u.id === currentUserId
            return (
              <tr key={u.id}>
                <td>
                  <Link to={`/users/${u.id}`}>{u.full_name || 'Student'}</Link>
                </td>
                <td>{[u.year, u.department].filter(Boolean).join(' · ') || '—'}</td>
                <td>
                  {u.rating_count > 0
                    ? `${Number(u.rating_avg).toFixed(1)} (${u.rating_count})`
                    : '—'}
                </td>
                <td>
                  {u.is_blocked ? 'Blocked' : u.is_admin ? 'Admin' : 'Active'}
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => onWarnUser(u)}
                    >
                      Warn
                    </Button>
                    {!isSelf ? (
                      <Button
                        variant={u.is_blocked ? 'secondary' : 'danger'}
                        disabled={busy}
                        onClick={() => onToggleBlock(u)}
                      >
                        {u.is_blocked ? 'Unblock' : 'Block'}
                      </Button>
                    ) : null}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
