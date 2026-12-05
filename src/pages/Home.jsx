import { useCallback, useEffect, useState } from 'react'
import { Package } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { ItemCard } from '../components/ItemCard.jsx'
import { Spinner } from '../components/Spinner.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { fetchListings } from '../lib/itemsApi.js'
import './Home.css'

export function Home() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  const loadPage = useCallback(
    async (offset = 0, append = false) => {
      if (append) {
        setLoadingMore(true)
      } else {
        setLoading(true)
      }
      setError('')

      try {
        const result = await fetchListings({
          isAuthenticated: Boolean(user),
          offset,
        })
        setItems((prev) => (append ? [...prev, ...result.items] : result.items))
        setHasMore(result.hasMore)
      } catch (err) {
        setError(err.message || 'Could not load listings.')
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [user],
  )

  useEffect(() => {
    loadPage(0, false)
  }, [loadPage])

  return (
    <section className="container home-page">
      <h1 style={{ fontSize: 'var(--text-2xl)' }}>Recent items</h1>

      {loading ? (
        <Spinner centered label="Loading items" />
      ) : error ? (
        <EmptyState
          icon={Package}
          title="Could not load items"
          body={error}
          action={
            <Button variant="primary" onClick={() => loadPage(0, false)}>
              Retry
            </Button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No items yet"
          body="No items yet. Be the first to list one."
          action={
            <Link to="/items/new" className="btn btn-primary">
              Sell an item
            </Link>
          }
        />
      ) : (
        <>
          <div className="home-grid">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>

          {hasMore ? (
            <div className="home-more">
              <Button
                variant="secondary"
                disabled={loadingMore}
                onClick={() => loadPage(items.length, true)}
              >
                {loadingMore ? 'Loading...' : 'Load more'}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}
