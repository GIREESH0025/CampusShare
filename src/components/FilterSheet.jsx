import { useEffect, useState } from 'react'
import { BottomSheet } from './BottomSheet.jsx'
import { Button } from './Button.jsx'
import { Chips } from './Chips.jsx'
import { Field } from './Field.jsx'
import { CONDITIONS, LISTING_TYPES } from '../config/items.js'

const TYPE_OPTIONS = [{ value: 'all', label: 'All' }, ...LISTING_TYPES]
const CONDITION_OPTIONS = ['All', ...CONDITIONS]

export function FilterSheet({ open, filters, onClose, onApply, onReset }) {
  const [draft, setDraft] = useState(filters)

  useEffect(() => {
    if (open) setDraft(filters)
  }, [open, filters])

  function handleSubmit(event) {
    event.preventDefault()
    onApply(draft)
    onClose()
  }

  return (
    <BottomSheet open={open} title="Filters" onClose={onClose}>
      <form className="filter-sheet-form" onSubmit={handleSubmit}>
        <div className="field">
          <span className="field-label">Type</span>
          <Chips
            label="Type"
            options={TYPE_OPTIONS}
            value={draft.listingType}
            wrap
            onChange={(value) => setDraft((prev) => ({ ...prev, listingType: value }))}
          />
        </div>

        <div className="filter-price-grid">
          <Field
            label="Min price (₹)"
            type="number"
            inputMode="numeric"
            min="0"
            placeholder="0"
            value={draft.minPrice}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, minPrice: event.target.value }))
            }
          />
          <Field
            label="Max price (₹)"
            type="number"
            inputMode="numeric"
            min="0"
            placeholder="Any"
            value={draft.maxPrice}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, maxPrice: event.target.value }))
            }
          />
        </div>

        <div className="field">
          <span className="field-label">Condition</span>
          <Chips
            label="Condition"
            options={CONDITION_OPTIONS}
            value={draft.condition}
            wrap
            onChange={(value) => setDraft((prev) => ({ ...prev, condition: value }))}
          />
        </div>

        <div className="filter-sheet-actions">
          <Button
            variant="secondary"
            onClick={() => {
              onReset()
              onClose()
            }}
          >
            Reset
          </Button>
          <Button type="submit" variant="primary">
            Apply
          </Button>
        </div>
      </form>
    </BottomSheet>
  )
}
