import { useState } from 'react'
import { Button } from './Button.jsx'
import { Chips } from './Chips.jsx'
import { Field } from './Field.jsx'
import { PhotoPicker } from './PhotoPicker.jsx'
import { COLLEGE } from '../config/college.js'
import { CATEGORIES, CONDITIONS, LISTING_TYPES } from '../config/items.js'
import './ItemForm.css'

export function ItemForm({
  initialValues,
  submitLabel = 'Publish item',
  busy = false,
  submitError = '',
  onSubmit,
  onCancel,
}) {
  const [listingType, setListingType] = useState(initialValues?.listing_type || 'sell')
  const [title, setTitle] = useState(initialValues?.title || '')
  const [category, setCategory] = useState(initialValues?.category || '')
  const [condition, setCondition] = useState(initialValues?.condition || 'Good')
  const [price, setPrice] = useState(
    initialValues?.price != null ? String(initialValues.price) : '',
  )
  const [swapWanted, setSwapWanted] = useState(initialValues?.swap_wanted || '')
  const [description, setDescription] = useState(initialValues?.description || '')
  const [meetupPoint, setMeetupPoint] = useState(
    initialValues?.meetup_point || COLLEGE.meetupPoints[0] || '',
  )
  const [photos, setPhotos] = useState(initialValues?.photos || [])
  const [errors, setErrors] = useState({})

  function validate() {
    const nextErrors = {}
    const cleanTitle = title.trim()

    if (cleanTitle.length < 2 || cleanTitle.length > 120) {
      nextErrors.title = 'Enter a title (2 to 120 characters).'
    }
    if (!CATEGORIES.includes(category)) {
      nextErrors.category = 'Choose a category.'
    }
    if (!CONDITIONS.includes(condition)) {
      nextErrors.condition = 'Choose a condition.'
    }
    if (listingType === 'sell') {
      const numericPrice = Number(price)
      if (!Number.isInteger(numericPrice) || numericPrice <= 0) {
        nextErrors.price = 'Enter a whole rupee price above 0.'
      }
    }
    if (listingType === 'swap' && swapWanted.trim().length < 2) {
      nextErrors.swapWanted = 'Describe what you want in return.'
    }
    if (description.length > 2000) {
      nextErrors.description = 'Description must stay under 2000 characters.'
    }
    if (!meetupPoint.trim()) {
      nextErrors.meetupPoint = 'Choose a campus meetup point.'
    }
    if (photos.length < 1 || photos.length > 4) {
      nextErrors.photos = 'Add at least 1 photo (max 4).'
    }

    return nextErrors
  }

  function handleFormSubmit(event) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onSubmit({
      listing_type: listingType,
      title: title.trim(),
      category,
      condition,
      price: listingType === 'sell' ? Number(price) : null,
      swap_wanted: listingType === 'swap' ? swapWanted.trim() : null,
      description: description.trim(),
      meetup_point: meetupPoint.trim(),
      photos,
    })
  }

  return (
    <form className="item-form" onSubmit={handleFormSubmit} noValidate>
      {submitError ? (
        <p className="item-form-error" role="alert">
          {submitError}
        </p>
      ) : null}

      <div className="field">
        <span className="field-label">Listing type</span>
        <Chips
          label="Listing type"
          options={LISTING_TYPES}
          value={listingType}
          wrap
          onChange={(value) => {
            setListingType(value)
            setErrors((prev) => ({ ...prev, price: '', swapWanted: '' }))
          }}
        />
      </div>

      <Field
        label="Title"
        type="text"
        placeholder="Casio fx-991EX scientific calculator"
        value={title}
        error={errors.title}
        disabled={busy}
        onChange={(event) => setTitle(event.target.value)}
      />

      <div className="item-form-row">
        <Field label="Category" error={errors.category}>
          {({ id, className, ...ariaProps }) => (
            <select
              id={id}
              className={className}
              value={category}
              disabled={busy}
              onChange={(event) => setCategory(event.target.value)}
              {...ariaProps}
            >
              <option value="">Select category</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field label="Condition" error={errors.condition}>
          {({ id, className, ...ariaProps }) => (
            <select
              id={id}
              className={className}
              value={condition}
              disabled={busy}
              onChange={(event) => setCondition(event.target.value)}
              {...ariaProps}
            >
              {CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {cond}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      {listingType === 'sell' ? (
        <Field
          label="Price (₹)"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          placeholder="350"
          value={price}
          error={errors.price}
          disabled={busy}
          onChange={(event) => setPrice(event.target.value)}
        />
      ) : null}

      {listingType === 'swap' ? (
        <Field
          label="What I want in return"
          type="text"
          placeholder="Engineering drawing kit or sem 3 notes"
          value={swapWanted}
          error={errors.swapWanted}
          disabled={busy}
          onChange={(event) => setSwapWanted(event.target.value)}
        />
      ) : null}

      <Field
        label="Description"
        as="textarea"
        placeholder="Condition notes, edition, or accessories included"
        value={description}
        error={errors.description}
        disabled={busy}
        onChange={(event) => setDescription(event.target.value)}
      />

      <Field label="Preferred meetup point" error={errors.meetupPoint}>
        {({ id, className, ...ariaProps }) => (
          <select
            id={id}
            className={className}
            value={meetupPoint}
            disabled={busy}
            onChange={(event) => setMeetupPoint(event.target.value)}
            {...ariaProps}
          >
            {COLLEGE.meetupPoints.map((spot) => (
              <option key={spot} value={spot}>
                {spot}
              </option>
            ))}
          </select>
        )}
      </Field>

      <PhotoPicker
        photos={photos}
        onChange={(nextPhotos) => {
          setPhotos(nextPhotos)
          setErrors((prev) => ({ ...prev, photos: '' }))
        }}
        error={errors.photos}
        disabled={busy}
      />

      <div className="item-form-actions">
        {onCancel ? (
          <Button variant="secondary" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  )
}
