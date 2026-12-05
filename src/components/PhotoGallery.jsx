import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Package } from 'lucide-react'
import './PhotoGallery.css'

export function PhotoGallery({ photos = [], title }) {
  const trackRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)

  if (!photos.length) {
    return (
      <div className="gallery">
        <div className="gallery-empty" aria-hidden="true">
          <Package size={32} />
        </div>
      </div>
    )
  }

  function scrollToIndex(index) {
    const clamped = Math.max(0, Math.min(photos.length - 1, index))
    const track = trackRef.current
    if (!track) return
    track.scrollTo({ left: clamped * track.clientWidth, behavior: 'smooth' })
    setActiveIndex(clamped)
  }

  function handleScroll() {
    const track = trackRef.current
    if (!track || !track.clientWidth) return
    const nextIndex = Math.round(track.scrollLeft / track.clientWidth)
    if (nextIndex !== activeIndex) {
      setActiveIndex(nextIndex)
    }
  }

  return (
    <div className="gallery">
      <div
        ref={trackRef}
        className="gallery-track"
        onScroll={handleScroll}
        role="region"
        aria-label={`${title} photos`}
      >
        {photos.map((url, index) => (
          <div key={url + index} className="gallery-slide">
            <img src={url} alt={`${title} photo ${index + 1}`} />
          </div>
        ))}
      </div>

      {photos.length > 1 ? (
        <>
          {activeIndex > 0 ? (
            <button
              type="button"
              className="gallery-nav gallery-nav-prev"
              aria-label="Previous photo"
              onClick={() => scrollToIndex(activeIndex - 1)}
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
          ) : null}

          {activeIndex < photos.length - 1 ? (
            <button
              type="button"
              className="gallery-nav gallery-nav-next"
              aria-label="Next photo"
              onClick={() => scrollToIndex(activeIndex + 1)}
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          ) : null}

          <div className="gallery-dots" aria-hidden="true">
            {photos.map((url, index) => (
              <span
                key={url + index}
                className={`gallery-dot ${index === activeIndex ? 'gallery-dot-active' : ''}`}
              />
            ))}
          </div>

          <span className="gallery-count">
            {activeIndex + 1} / {photos.length}
          </span>
        </>
      ) : null}
    </div>
  )
}
