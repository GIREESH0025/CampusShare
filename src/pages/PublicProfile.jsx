import { useCallback, useEffect, useState } from 'react'
import { Flag, Package, Star } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { Chips } from '../components/Chips.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { ItemCard } from '../components/ItemCard.jsx'
import { ReportSheet } from '../components/ReportSheet.jsx'
import { Spinner } from '../components/Spinner.jsx'
import { StarRating } from '../components/StarRating.jsx'
import { Toast } from '../components/Toast.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { fetchPublicProfileData } from '../lib/profilesApi.js'
import './Profile.css'

const TABS = [
  { value: 'listings', label: 'Listings' },
  { value: 'reviews', label: 'Reviews' },
]

export function PublicProfile() {
  const { id } = useParams()
  const { user } = useAuth()

  const [profile, setProfile] = useState(null)
  const [items, setItems] = useState([])
  const [reviews, setReviews] = useState([])
  const [activeTab, setActiveTab] = useState('listings')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState(null)
  const [reportOpen, setReportOpen] = useState(false)

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchPublicProfileData(id)
      setProfile(result?.profile || null)
      setItems(result?.items || [])
      setReviews(result?.reviews || [])
    } catch (err) {
      setError(err.message || 'Could not load profile.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  if (loading) return <Spinner centered label="Loading profile" />

  if (error) {
    return (
      <section className="container profile-page">
        <EmptyState
          title="Could not load profile"
          body={error}
          action={
            <Button variant="primary" onClick={loadProfile}>
              Retry
            </Button>
          }
        />
      </section>
    )
  }

  if (!profile) {
    return (
      <section className="container profile-page">
        <EmptyState
          title="Student not found"
          body="This profile does not exist."
          action={
            <Link to="/home" className="btn btn-primary">
              Back to items
            </Link>
          }
        />
      </section>
    )
  }

  const isOwn = user?.id === profile.id
  const residenceLabel =
    profile.residence === 'hostel'
      ? 'Hostel'
      : profile.residence === 'day_scholar'
        ? 'Day scholar'
        : ''

  return (
    <section className="container profile-page">
      <div className="profile-card">
        <div className="profile-header">
          <div>
            <h1 className="profile-name">{profile.full_name || 'Student'}</h1>
            <p className="profile-meta">
              {[profile.year, profile.department, residenceLabel]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <span className="profile-rating-pill">
            <Star size={16} aria-hidden="true" />
            <span>
              {profile.rating_count > 0
                ? `${Number(profile.rating_avg).toFixed(1)} (${profile.rating_count})`
                : 'No ratings yet'}
            </span>
          </span>
        </div>

        <div className="profile-actions">
          {isOwn ? (
            <Link to="/me" className="btn btn-secondary">
              Go to my page
            </Link>
          ) : (
            <Button variant="ghost" onClick={() => setReportOpen(true)}>
              <Flag size={16} aria-hidden="true" />
              <span>Report user</span>
            </Button>
          )}
        </div>
      </div>

      <Chips label="Profile tabs" options={TABS} value={activeTab} onChange={setActiveTab} />

      {activeTab === 'listings' ? (
        items.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No active listings"
            body="This student has no available items right now."
          />
        ) : (
          <div className="profile-grid">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews yet"
          body="No ratings have been left for this student yet."
        />
      ) : (
        <div className="review-list">
          {reviews.map((review) => (
            <article key={review.id} className="review-card">
              <div className="review-top">
                <span className="review-author">{review.reviewer_name}</span>
                <StarRating value={review.rating} readOnly size={15} />
              </div>
              {review.comment ? <p className="review-comment">{review.comment}</p> : null}
            </article>
          ))}
        </div>
      )}

      <ReportSheet
        open={reportOpen}
        targetType="user"
        targetId={profile.id}
        onClose={() => setReportOpen(false)}
        onSubmitted={() =>
          setToast({ type: 'success', message: 'Report submitted for review.' })
        }
      />

      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </section>
  )
}
