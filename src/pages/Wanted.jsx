import { useCallback, useEffect, useState } from 'react'
import { Calendar, ClipboardList, Flag, MessageSquare, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { Chips } from '../components/Chips.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { ReportSheet } from '../components/ReportSheet.jsx'
import { Spinner } from '../components/Spinner.jsx'
import { Toast } from '../components/Toast.jsx'
import { CATEGORIES } from '../config/items.js'
import { useAuth } from '../context/AuthContext.jsx'
import {
  fetchWantedPosts,
  startWantedConversation,
  updateWantedStatus,
} from '../lib/wantedApi.js'
import './Wanted.css'

const CATEGORY_OPTIONS = ['All', ...CATEGORIES]

export function Wanted() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [category, setCategory] = useState('All')
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [toast, setToast] = useState(null)
  const [reportTargetId, setReportTargetId] = useState('')

  const loadPosts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const rows = await fetchWantedPosts({
        isAuthenticated: Boolean(user),
        userId: user?.id,
        category,
      })
      setPosts(rows)
    } catch (err) {
      setError(err.message || 'Could not load wanted board.')
    } finally {
      setLoading(false)
    }
  }, [user, category])

  useEffect(() => {
    loadPosts()
  }, [loadPosts])

  async function handleIHaveThis(post) {
    if (!user) {
      navigate('/login?next=/wanted')
      return
    }
    setBusyId(post.id)
    try {
      const convId = await startWantedConversation(post.id)
      navigate(`/chats/${convId}`)
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Could not open chat.' })
      setBusyId('')
    }
  }

  async function handleStatusChange(postId, status) {
    if (!user) return
    setBusyId(postId)
    try {
      await updateWantedStatus({ userId: user.id, postId, status })
      setToast({
        type: 'success',
        message: status === 'fulfilled' ? 'Marked as fulfilled.' : 'Post closed.',
      })
      await loadPosts()
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Could not update post.' })
    } finally {
      setBusyId('')
    }
  }

  return (
    <section className="container wanted-page">
      <div className="wanted-header">
        <h1 className="wanted-title">Wanted</h1>
        <Link to="/wanted/new" className="btn btn-primary">
          <Plus size={18} aria-hidden="true" />
          <span>I need...</span>
        </Link>
      </div>

      <Chips
        label="Wanted categories"
        options={CATEGORY_OPTIONS}
        value={category}
        onChange={setCategory}
      />

      {loading ? (
        <Spinner centered label="Loading wanted posts" />
      ) : error ? (
        <EmptyState
          title="Could not load wanted board"
          body={error}
          action={<Button variant="primary" onClick={loadPosts}>Retry</Button>}
        />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No wanted posts yet"
          body="Requests from fellow students will appear here."
          action={
            <Link to="/wanted/new" className="btn btn-primary">
              Post what you need
            </Link>
          }
        />
      ) : (
        <div className="wanted-list">
          {posts.map((post) => {
            const isOwner = user?.id && user.id === post.user_id
            const isOpen = post.status === 'open'

            return (
              <article key={post.id} className="wanted-card">
                <div className="wanted-card-top">
                  <h2 className="wanted-card-title">{post.title}</h2>
                  <span
                    className={`badge ${
                      post.status === 'open' ? 'badge-free' : 'badge-hidden'
                    }`}
                  >
                    {post.status}
                  </span>
                </div>

                <div className="wanted-card-meta">
                  <span>{post.category}</span>
                  {post.needed_by ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={14} aria-hidden="true" />
                      <span>By {post.needed_by}</span>
                    </span>
                  ) : null}
                  {post.poster_name ? (
                    <Link to={`/users/${post.user_id}`}>{post.poster_name}</Link>
                  ) : null}
                </div>

                {post.note ? <p className="wanted-card-note">{post.note}</p> : null}

                <div className="wanted-card-actions">
                  {isOwner ? (
                    isOpen ? (
                      <>
                        <Button
                          variant="primary"
                          disabled={busyId === post.id}
                          onClick={() => handleStatusChange(post.id, 'fulfilled')}
                        >
                          Mark fulfilled
                        </Button>
                        <Button
                          variant="secondary"
                          disabled={busyId === post.id}
                          onClick={() => handleStatusChange(post.id, 'closed')}
                        >
                          Close
                        </Button>
                      </>
                    ) : null
                  ) : isOpen ? (
                    <>
                      <Button
                        variant="primary"
                        disabled={busyId === post.id}
                        onClick={() => handleIHaveThis(post)}
                      >
                        <MessageSquare size={16} aria-hidden="true" />
                        <span>{busyId === post.id ? 'Opening...' : 'I have this'}</span>
                      </Button>
                      {user ? (
                        <Button
                          variant="ghost"
                          aria-label="Report post"
                          onClick={() => setReportTargetId(post.id)}
                        >
                          <Flag size={16} aria-hidden="true" />
                        </Button>
                      ) : null}
                    </>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      )}

      <ReportSheet
        open={Boolean(reportTargetId)}
        targetType="wanted"
        targetId={reportTargetId}
        onClose={() => setReportTargetId('')}
        onSubmitted={() =>
          setToast({ type: 'success', message: 'Report submitted for review.' })
        }
      />

      <Toast message={toast?.message} type={toast?.type} onClose={() => setToast(null)} />
    </section>
  )
}
