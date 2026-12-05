import { useCallback, useEffect, useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { Spinner } from '../components/Spinner.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useUnread } from '../context/UnreadContext.jsx'
import {
  fetchNotifications,
  formatNotification,
  markAllNotificationsRead,
  markNotificationRead,
} from '../lib/notificationsApi.js'
import './Notifications.css'

export function Notifications() {
  const { user } = useAuth()
  const { refreshUnread } = useUnread()
  const navigate = useNavigate()

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyAll, setBusyAll] = useState(false)

  const loadList = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    setError('')
    try {
      const rows = await fetchNotifications(user.id)
      setItems(rows)
    } catch (err) {
      setError(err.message || 'Could not load notifications.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadList()
  }, [loadList])

  async function handleOpen(notif, target) {
    if (!notif.is_read) {
      await markNotificationRead(notif.id)
      setItems((prev) =>
        prev.map((row) => (row.id === notif.id ? { ...row, is_read: true } : row)),
      )
      refreshUnread()
    }
    if (target) navigate(target)
  }

  async function handleMarkAll() {
    if (!user?.id) return
    setBusyAll(true)
    try {
      await markAllNotificationsRead(user.id)
      setItems((prev) => prev.map((row) => ({ ...row, is_read: true })))
      refreshUnread()
    } catch (err) {
      setError(err.message || 'Could not update notifications.')
    } finally {
      setBusyAll(false)
    }
  }

  const hasUnread = items.some((n) => !n.is_read)

  return (
    <section className="container notif-page">
      <div className="notif-header">
        <h1 className="notif-title">Notifications</h1>
        {hasUnread ? (
          <Button variant="secondary" disabled={busyAll} onClick={handleMarkAll}>
            <CheckCheck size={16} aria-hidden="true" />
            <span>{busyAll ? 'Marking...' : 'Mark all read'}</span>
          </Button>
        ) : null}
      </div>

      {loading ? (
        <Spinner centered label="Loading notifications" />
      ) : error ? (
        <EmptyState
          title="Could not load notifications"
          body={error}
          action={<Button variant="primary" onClick={loadList}>Retry</Button>}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          body="Updates on offers, deals, and reports will appear here."
        />
      ) : (
        <div className="notif-list">
          {items.map((notif) => {
            const info = formatNotification(notif)
            const time = new Date(notif.created_at).toLocaleString([], {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })

            return (
              <button
                key={notif.id}
                type="button"
                className={`notif-card ${!notif.is_read ? 'notif-card-unread' : ''}`}
                onClick={() => handleOpen(notif, info.to)}
              >
                <div className="notif-card-main">
                  <span className="notif-card-title">{info.title}</span>
                  <span className="notif-card-body">{info.body}</span>
                  <span className="notif-card-time">{time}</span>
                </div>
                {!notif.is_read ? (
                  <span className="notif-dot" aria-label="Unread" />
                ) : null}
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
