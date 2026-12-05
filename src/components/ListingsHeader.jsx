import { useId } from 'react'

const QUICK_TYPE_TABS = [
  { value: 'all', label: 'All' },
  { value: 'sell', label: 'Sell' },
  { value: 'free', label: 'Free' },
  { value: 'swap', label: 'Swap' },
]

export function ListingsHeader({
  totalCount,
  loading,
  error,
  listingType,
  onListingTypeChange,
  sort,
  onSortChange,
}) {
  const sortId = useId()

  return (
    <div className="home-listings-bar">
      <div className="home-listings-heading">
        <h1 className="home-listings-title">Recent listings</h1>
        {!loading && !error ? (
          <span className="home-listings-count">
            {totalCount} {totalCount === 1 ? 'result' : 'results'}
          </span>
        ) : null}
      </div>

      <div className="home-listings-actions">
        <div className="home-type-tabs" role="group" aria-label="Listing type">
          {QUICK_TYPE_TABS.map((tab) => {
            const active = listingType === tab.value
            return (
              <button
                key={tab.value}
                type="button"
                className={`home-type-tab ${active ? 'home-type-tab-active' : ''}`}
                aria-pressed={active}
                onClick={() => onListingTypeChange(tab.value)}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="home-sort-wrap">
          <label htmlFor={sortId} className="home-sort-label">
            Sort
          </label>
          <select
            id={sortId}
            className="home-sort-select"
            value={sort}
            onChange={(event) => onSortChange(event.target.value)}
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price low to high</option>
            <option value="price_desc">Price high to low</option>
          </select>
        </div>
      </div>
    </div>
  )
}
