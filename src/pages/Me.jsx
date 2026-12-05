import { useCallback, useEffect, useState } from 'react'
import { Handshake, LogOut, Package, Pencil, Shield, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { Chips } from '../components/Chips.jsx'
import { EditProfileSheet } from '../components/EditProfileSheet.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { ItemCard } from '../components/ItemCard.jsx'
import { ReviewSheet } from '../components/ReviewSheet.jsx'
import { Spinner } from '../components/Spinner.jsx'
import { StarRating } from '../components/StarRating.jsx'
import { Toast } from '../components/Toast.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import {
  fetchMyDeals,
  fetchMyListings,
  fetchReviewsForUser,
} from '../lib/profilesApi.js'
import { fetchMyReviewedItemIds } from '../lib/reviewsApi.js'
import './Profile.css'

const TABS = [
  { value: 'listings', label: 'My listings' },
  { value: 'deals', label: 'My deals' },
  { value: 'reviews', label: 'Reviews' },
]

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'available', label: 'Available' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'taken', label: 'Taken' },
  { value: 'hidden', label: 'Hidden' },
]

export function Me() {
  const { user, profile, isAdmin, refreshProfile, signOut } = useAuth()
  const [activeTab, setActiveTab] = useState('listings')
  const [statusFilter, setStatusFilter] = useState('all')
  const [editOpen, setEditOpen] = useState(false)
  const [toast, setToast] = useState(null)

  const [listings, setListings] = useState([])
  const [deals, setDeals] = useState([])
  const [reviews, setReviews] = useState([])
  const [reviewedIds, setReviewedIds] = useState(new Set())
  const [reviewItem, setReviewItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    setError('')
    try {
      const [myItems, myDeals, myReviews, myReviewedIds] = await Promise.all([
        fetchMyListings(user.id),
        fetchMyDeals(user.id),
        fetchReviewsForUser(user.id),
        fetchMyReviewedItemIds(user.id),
      ])
      setListings(myItems)
      setDeals(myDeals)
      setReviews(myReviews)
      setReviewedIds(myReviewedIds)
    } catch (err) {
      setError(err.message || 'Could not load your profile data.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadData()
  }, [loadData])

  const filteredListings =
    statusFilter === 'all'
      ? listings
      : listings.filter((item) => item.status === statusFilter)

  const residenceLabel =
    profile?.residence === 'hostel' ? 'Hostel' : 'Day scholar'

  return (
    <section className="container profile-page">
      <div className="profile-card">
        <div className="profile-header">
          <div>
            <h1 className="profile-name">{profile?.full_name || 'Student'}</h1>
            <p className="profile-meta">
              {[profile?.year, profile?.department, residenceLabel]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <span className="profile-rating-pill">
            <Star size={16} aria-hidden="true" />
            <span>
              {profile?.rating_count > 0
                ? `${Number(profile.rating_avg).toFixed(1)} (${profile.rating_count})`
                : 'No ratings yet'}
            </span>
          </span>
        </div>

        <div className="profile-actions">
          <Button variant="secondary" onClick={() => setEditOpen(true)}>
            <Pencil size={16} aria-hidden="true" />
            <span>Edit profile</span>
          </Button>

          {isAdmin ? (
            <Link to="/admin" className="btn btn-secondary">
              <Shield size={16} aria-hidden="true" />
              <span>Admin</span>
            </Link>
          ) : null}

          <Button variant="ghost" onClick={signOut}>
            <LogOut size={16} aria-hidden="true" />
            <span>Sign out</span>
          </Button>
        </div>
      </div>

      <Chips label="Profile sections" options={TABS} value={activeTab} onChange={setActiveTab} />

      {loading ? (
        <Spinner centered label="Loading your items" />
      ) : error ? (
        <EmptyState
          title="Could not load your data"
          body={error}
          action={
            <Button variant="primary" onClick={loadData}>
              Retry
            </Button>
          }
        />
      ) : activeTab === 'listings' ? (
        <>
          <Chips
            label="Filter listings by status"
            options={STATUS_FILTERS}
            value={statusFilter}
            onChange={setStatusFilter}
          />
          {filteredListings.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No listings here"
              body={
                statusFilter === 'all'
                  ? 'You have not listed any items yet.'
                  : `You have no ${statusFilter} listings.`
              }
              action={
                <Link to="/items/new" className="btn btn-primary">
                  Sell an item
                </Link>
              }
            />
          ) : (
            <div className="profile-grid">
              {filteredListings.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </>
      ) : activeTab === 'deals' ? (
        deals.length === 0 ? (
          <EmptyState
            icon={Handshake}
            title="No deals yet"
            body="Items you reserve or collect will appear here."
          />
        ) : (
          <div className="profile-grid">
            {deals.map((item) => (
              <div key={item.id} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <ItemCard item={item} />
                {item.status === 'taken' && !reviewedIds.has(item.id) ? (
                  <Button variant="secondary" fullWidth onClick={() => setReviewItem(item)}>
                    Rate deal
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        )
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews yet"
          body="Ratings from completed handovers will appear here."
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

      <EditProfileSheet
        open={editOpen}
        userId={user?.id}
        profile={profile}
        onClose={() => setEditOpen(false)}
        onSaved={async () => {
          await refreshProfile()
          setToast({ type: 'success', message: 'Profile updated.' })
        }}
      />

      <ReviewSheet
        open={Boolean(reviewItem)}
        itemId={reviewItem?.id}
        itemTitle={reviewItem?.title}
        onClose={() => setReviewItem(null)}
        onSubmitted={async () => {
          await loadData()
          await refreshProfile()
          setToast({ type: 'success', message: 'Rating submitted.' })
        }}
      />

      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </section>
  )
}
