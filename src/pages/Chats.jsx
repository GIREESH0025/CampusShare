import { useCallback, useEffect, useState } from 'react'
import { MessageSquare, Package } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { Spinner } from '../components/Spinner.jsx'
import { StatusBadge } from '../components/StatusBadge.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { fetchInboxConversations } from '../lib/chatApi.js'
import { supabase } from '../lib/supabase.js'
import './Chats.css'

function formatShortTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  const diffHours = (Date.now() - date.getTime()) / 3600000
  if (diffHours < 24) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  return date.toLocaleDateString([], { day: 'numeric', month: 'short' })
}

export function Chats() {
  const { user } = useAuth()
  const [conversations, setConversations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadInbox = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    setError('')
    try {
      const rows = await fetchInboxConversations(user.id)
      setConversations(rows)
    } catch (err) {
      setError(err.message || 'Could not load chats.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadInbox()
  }, [loadInbox])

  useEffect(() => {
    if (!supabase || !user?.id) return undefined

    const channel = supabase
      .channel(`inbox-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversations' },
        () => {
          loadInbox()
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user?.id, loadInbox])

  return (
    <section className="container inbox-page">
      <h1 className="inbox-title">Chats</h1>

      {loading ? (
        <Spinner centered label="Loading conversations" />
      ) : error ? (
        <EmptyState
          title="Could not load chats"
          body={error}
          action={
            <Button variant="primary" onClick={loadInbox}>
              Retry
            </Button>
          }
        />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No messages yet"
          body="Open an item and tap Chat to start talking with the owner."
          action={
            <Link to="/home" className="btn btn-primary">
              Browse items
            </Link>
          }
        />
      ) : (
        <div className="inbox-list">
          {conversations.map((conv) => {
            const thumb = conv.item?.photos?.[0]
            return (
              <Link
                key={conv.id}
                to={`/chats/${conv.id}`}
                className={`inbox-row ${conv.unread ? 'inbox-row-unread' : ''}`}
              >
                <div className="inbox-thumb">
                  {thumb ? (
                    <img src={thumb} alt={conv.item?.title || 'Item'} loading="lazy" />
                  ) : (
                    <Package size={20} aria-hidden="true" />
                  )}
                </div>

                <div className="inbox-body">
                  <div className="inbox-top">
                    <span className="inbox-name">{conv.otherUser?.full_name}</span>
                    <span className="inbox-time">{formatShortTime(conv.last_message_at)}</span>
                  </div>

                  <div className="inbox-top">
                    <span className="inbox-item-title">
                      {conv.item?.title ||
                        (conv.wantedPost ? `Wanted: ${conv.wantedPost.title}` : 'Chat')}
                    </span>
                    {conv.item?.status && conv.item.status !== 'available' ? (
                      <StatusBadge status={conv.item.status} />
                    ) : null}
                  </div>

                  <div className="inbox-preview-row">
                    <span className="inbox-preview">
                      {conv.last_message_preview || 'No messages yet'}
                    </span>
                    {conv.unread ? (
                      <span className="inbox-unread-dot" aria-label="Unread messages" />
                    ) : null}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
