import { useRef, useState } from 'react'
import { Camera, ImagePlus, X } from 'lucide-react'
import { Button } from './Button.jsx'
import { compressListingPhoto, MAX_PHOTOS } from '../lib/images.js'
import './PhotoPicker.css'

export function PhotoPicker({ photos, onChange, error, disabled = false }) {
  const galleryRef = useRef(null)
  const cameraRef = useRef(null)
  const [compressing, setCompressing] = useState(false)
  const [localError, setLocalError] = useState('')

  const remaining = MAX_PHOTOS - photos.length

  async function handleFiles(fileList) {
    const incoming = Array.from(fileList || [])
    if (!incoming.length) return

    setLocalError('')
    if (incoming.length > remaining) {
      setLocalError(`You can add up to ${MAX_PHOTOS} photos total.`)
    }

    const slice = incoming.slice(0, remaining)
    if (!slice.length) return

    setCompressing(true)
    const added = []
    try {
      for (const rawFile of slice) {
        const compressed = await compressListingPhoto(rawFile)
        const previewUrl = URL.createObjectURL(compressed)
        added.push({
          id: crypto.randomUUID(),
          file: compressed,
          previewUrl,
          isExisting: false,
        })
      }
    } catch (err) {
      setLocalError(err.message || 'Could not process one of the selected photos.')
    } finally {
      setCompressing(false)
      if (added.length) {
        onChange([...photos, ...added])
      }
    }
  }

  function handleRemove(photoId) {
    const target = photos.find((item) => item.id === photoId)
    if (target && !target.isExisting && target.previewUrl) {
      URL.revokeObjectURL(target.previewUrl)
    }
    onChange(photos.filter((item) => item.id !== photoId))
  }

  const displayError = localError || error

  return (
    <div className="photo-picker">
      <span className="field-label">
        Photos ({photos.length}/{MAX_PHOTOS})
      </span>
      <p className="field-hint">
        Add 1 to 4 photos. Images are compressed automatically before upload.
      </p>

      {photos.length > 0 ? (
        <div className="photo-picker-grid">
          {photos.map((photo, index) => (
            <div key={photo.id} className="photo-tile">
              <img src={photo.previewUrl} alt={`Listing photo ${index + 1}`} />
              {index === 0 ? <span className="photo-tile-badge">Cover</span> : null}
              <button
                type="button"
                className="photo-tile-remove"
                aria-label={`Remove photo ${index + 1}`}
                disabled={disabled || compressing}
                onClick={() => handleRemove(photo.id)}
              >
                <span className="photo-tile-remove-pill">
                  <X size={16} aria-hidden="true" />
                </span>
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {remaining > 0 ? (
        <div className="photo-picker-actions">
          <Button
            variant="secondary"
            disabled={disabled || compressing}
            onClick={() => galleryRef.current?.click()}
          >
            <ImagePlus size={18} aria-hidden="true" />
            <span>{compressing ? 'Compressing...' : 'Choose photos'}</span>
          </Button>
          <Button
            variant="secondary"
            disabled={disabled || compressing}
            onClick={() => cameraRef.current?.click()}
          >
            <Camera size={18} aria-hidden="true" />
            <span>Take photo</span>
          </Button>
        </div>
      ) : null}

      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          handleFiles(event.target.files)
          event.target.value = ''
        }}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(event) => {
          handleFiles(event.target.files)
          event.target.value = ''
        }}
      />

      {displayError ? (
        <p className="field-error" role="alert">
          {displayError}
        </p>
      ) : null}
    </div>
  )
}
