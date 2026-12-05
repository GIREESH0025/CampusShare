import { useCallback, useEffect, useId, useState } from 'react'
import { Package, Search, SlidersHorizontal, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { Chips } from '../components/Chips.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { FilterSheet } from '../components/FilterSheet.jsx'
import { ItemCard } from '../components/ItemCard.jsx'
import { ListingsHeader } from '../components/ListingsHeader.jsx'
import { Spinner } from '../components/Spinner.jsx'
import { CATEGORIES } from '../config/items.js'
import { useAuth } from '../context/AuthContext.jsx'
import { fetchListings } from '../lib/itemsApi.js'
import './Home.css'

const CATEGORY_OPTIONS = ['All', ...CATEGORIES]
const DEFAULT_FILTERS = {
  listingType: 'all',
  minPrice: '',
  maxPrice: '',
  condition: 'All',
}

export function Home() {
  const { user } = useAuth()
  const searchId = useId()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [sort, setSort] = useState('newest')
  const [sheetOpen, setSheetOpen] = useState(false)

  const [items, setItems] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput)
    }, 250)
    return () => clearTimeout(timer)
  }, [searchInput])

  const activeFilterCount =
    (filters.listingType !== 'all' ? 1 : 0) +
    (filters.condition !== 'All' ? 1 : 0) +
    (filters.minPrice !== '' || filters.maxPrice !== '' ? 1 : 0)

  const hasAnyCriteria =
    Boolean(search.trim()) || category !== 'All' || activeFilterCount > 0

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
          search,
          category,
          listingType: filters.listingType,
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
          condition: filters.condition,
          sort,
          offset,
        })
        setItems((prev) => (append ? [...prev, ...result.items] : result.items))
        setTotalCount(result.totalCount ?? 0)
        setHasMore(result.hasMore)
      } catch (err) {
        setError(err.message || 'Could not load listings.')
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [user, search, category, filters, sort],
  )

  useEffect(() => {
    loadPage(0, false)
  }, [loadPage])

  function clearAll() {
    setSearchInput('')
    setSearch('')
    setCategory('All')
    setFilters(DEFAULT_FILTERS)
    setSort('newest')
  }

  return (
    <section className="container home-page">
      <div className="home-controls">
        <div className="home-search-row">
          <div className="home-search-wrap">
            <label htmlFor={searchId} className="sr-only">
              Search items
            </label>
            <Search size={18} className="home-search-icon" aria-hidden="true" />
            <input
              id={searchId}
              type="search"
              className="home-search-input"
              placeholder="Search books, calculators, lab coats..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
            {searchInput ? (
              <button
                type="button"
                className="home-search-clear"
                aria-label="Clear search"
                onClick={() => {
                  setSearchInput('')
                  setSearch('')
                }}
              >
                <X size={16} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            className={`home-filter-btn ${activeFilterCount > 0 ? 'home-filter-btn-active' : ''}`}
            onClick={() => setSheetOpen(true)}
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span>
              {activeFilterCount > 0 ? `Filters (${activeFilterCount})` : 'Filters'}
            </span>
          </button>
        </div>

        <div className="home-chips">
          <Chips
            label="Categories"
            options={CATEGORY_OPTIONS}
            value={category}
            onChange={setCategory}
          />
        </div>
      </div>

      <ListingsHeader
        totalCount={totalCount}
        loading={loading}
        error={error}
        listingType={filters.listingType}
        onListingTypeChange={(listingType) =>
          setFilters((prev) => ({ ...prev, listingType }))
        }
        sort={sort}
        onSortChange={setSort}
      />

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
          title={hasAnyCriteria ? 'No matching items' : 'No items yet'}
          body={
            hasAnyCriteria
              ? 'Try another search term or clear your filters.'
              : 'No items yet. Be the first to list one.'
          }
          action={
            hasAnyCriteria ? (
              <Button variant="secondary" onClick={clearAll}>
                Clear filters
              </Button>
            ) : (
              <Link to="/items/new" className="btn btn-primary">
                Sell an item
              </Link>
            )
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

      <FilterSheet
        open={sheetOpen}
        filters={filters}
        onClose={() => setSheetOpen(false)}
        onApply={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />
    </section>
  )
}
