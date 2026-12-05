import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from './Button.jsx'
import { EmptyState } from './EmptyState.jsx'

export function AdminReportsTab({ reports, busy, onAction }) {
  const [filter, setFilter] = useState('open')
  const [expandedId, setExpandedId] = useState('')

  const visible =
    filter === 'open' ? reports.filter((r) => r.status === 'open') : reports

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`chip ${filter === 'open' ? 'chip-active' : ''}`}
          onClick={() => setFilter('open')}
        >
          Open ({reports.filter((r) => r.status === 'open').length})
        </button>
        <button
          type="button"
          className={`chip ${filter === 'all' ? 'chip-active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All ({reports.length})
        </button>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No reports here"
          body={filter === 'open' ? 'The open reports queue is clear.' : 'No reports yet.'}
        />
      ) : (
        <div className="admin-reports-list">
          {visible.map((rep) => {
            const snapshot = Array.isArray(rep.conversation_snapshot)
              ? rep.conversation_snapshot
              : []
            const isExpanded = expandedId === rep.id

            return (
              <article key={rep.id} className="admin-report-card">
                <div className="admin-report-top">
                  <div>
                    <span className="badge badge-free">{rep.target_type}</span>{' '}
                    <span className={`badge ${rep.status === 'open' ? 'badge-reserved' : 'badge-hidden'}`}>
                      {rep.status}
                    </span>
                  </div>
                  <span className="admin-muted">
                    {new Date(rep.created_at).toLocaleDateString()}
                  </span>
                </div>

                <div>
                  <p className="admin-report-reason">{rep.reason}</p>
                  <p className="admin-muted">Reported by {rep.reporter_name}</p>
                </div>

                {rep.details ? <p>{rep.details}</p> : null}

                <div className="admin-report-target">
                  {rep.target_item ? (
                    <Link to={`/items/${rep.target_item.id}`}>
                      Listing: {rep.target_item.title} ({rep.target_item.status})
                    </Link>
                  ) : rep.target_wanted ? (
                    <span>Wanted: {rep.target_wanted.title}</span>
                  ) : rep.target_user ? (
                    <Link to={`/users/${rep.target_user.id}`}>
                      Student: {rep.target_user.full_name || rep.target_user.id}
                    </Link>
                  ) : (
                    <span>Target ID: {rep.target_id}</span>
                  )}
                </div>

                {snapshot.length > 0 ? (
                  <div>
                    <button
                      type="button"
                      className="login-text-btn"
                      onClick={() => setExpandedId(isExpanded ? '' : rep.id)}
                    >
                      {isExpanded
                        ? 'Hide chat snapshot'
                        : `View chat snapshot (${snapshot.length} messages)`}
                    </button>
                    {isExpanded ? (
                      <div className="admin-snapshot-box">
                        {snapshot.map((msg) => (
                          <p key={msg.id} className="admin-snapshot-line">
                            <span>{msg.body}</span>
                          </p>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {rep.status === 'open' ? (
                  <div className="admin-report-actions">
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => onAction({ kind: 'dismiss', report: rep })}
                    >
                      Dismiss
                    </Button>
                    {rep.target_item && rep.target_item.status !== 'removed' ? (
                      <Button
                        variant="danger"
                        disabled={busy}
                        onClick={() => onAction({ kind: 'remove_item', report: rep })}
                      >
                        Remove listing
                      </Button>
                    ) : null}
                    {rep.target_user_id ? (
                      <>
                        <Button
                          variant="secondary"
                          disabled={busy}
                          onClick={() => onAction({ kind: 'warn', report: rep })}
                        >
                          Warn
                        </Button>
                        <Button
                          variant="danger"
                          disabled={busy}
                          onClick={() => onAction({ kind: 'block', report: rep })}
                        >
                          Block user
                        </Button>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
