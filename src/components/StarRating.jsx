import { Star } from 'lucide-react'
import './StarRating.css'

export function StarRating({
  value = 0,
  onChange,
  readOnly = false,
  size = 18,
  label = 'Rating',
}) {
  const filledCount = Math.round(Number(value) || 0)

  if (readOnly) {
    return (
      <span className="star-readonly" aria-label={`${value} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            fill={star <= filledCount ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        ))}
      </span>
    )
  }

  return (
    <div className="star-row" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= filledCount
        return (
          <button
            key={star}
            type="button"
            className="star-btn"
            role="radio"
            aria-checked={star === filledCount}
            aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
            onClick={() => onChange?.(star)}
          >
            <Star
              size={24}
              fill={active ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        )
      })}
    </div>
  )
}
