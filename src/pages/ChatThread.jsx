import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { ArrowLeft, Package, Send } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { ConfirmDialog } from '../components/ConfirmDialog.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { MessageBubble } from '../components/MessageBubble.jsx'
import { OfferCard } from '../components/OfferCard.jsx'
import { OfferSheet } from '../components/OfferSheet.jsx'
import { ReviewSheet } from '../components/ReviewSheet.jsx'
import { Spinner } from '../components/Spinner.jsx'
import { StatusBadge } from '../components/StatusBadge.jsx'
import { Toast } from '../components/Toast.jsx'
import { TypeBadge } from '../components/TypeBadge.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useUnread } from '../context/UnreadContext.jsx'
import {
  fetchChatThread,
  markConversationRead,
  sendTextMessage,
} from '../lib/chatApi.js'
import {
  acceptOffer,
  cancelReservation,
  counterOffer,
  fetchConversationOffers,
  makeOffer,
  markTaken,
  rejectOffer,
} from '../lib/offersApi.js'
import { hasUserReviewedItem } from '../lib/reviewsApi.js'
import { supabase } from '../lib/supabase.js'
import './ChatThread.css'

const MAX_MESSAGE_LEN = 1000

export function ChatThread() {
  const { id } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user, isBlocked } = useAuth()
  const { refreshUnread } = useUnread()
  const inputId = useId()
  const endRef = useRef(null)

  const [conversation, setConversation] = useState(null)
  const [item, setItem] = useState(null)
  const [otherUser, setOtherUser] = useState(null)
  const [messages, setMessages] = useState([])
  const [offers, setOffers] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [offerBusy, setOfferBusy] = useState(false)
  const [sendError, setSendError] = useState('')
  const [toast, setToast] = useState(null)
  const [offerSheet, setOfferSheet] = useState({ open: false, mode: 'offer', offer: null })
  const [confirmAction, setConfirmAction] = useState(null)
  const [alreadyReviewed, setAlreadyReviewed] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)

  const loadThread = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    setError('')
    try {
      const [data, offerRows] = await Promise.all([
        fetchChatThread(id, user.id),
        fetchConversationOffers(id),
      ])
      if (!data) {
        setConversation(null)
      } else {
        setConversation(data.conversation)
        setItem(data.item)
        setOtherUser(data.otherUser)
        setMessages(data.messages)
        setOffers(offerRows)
        if (data.item?.status === 'taken') {
          const reviewed = await hasUserReviewedItem(data.item.id, user.id)
          setAlreadyReviewed(reviewed)
        } else {
          setAlreadyReviewed(false)
        }
        await markConversationRead(id)
        refreshUnread()
      }
    } catch (err) {
      setError(err.message || 'Could not load chat.')
    } finally {
      setLoading(false)
    }
  }, [id, user?.id, refreshUnread])

  useEffect(() => {
    loadThread()
  }, [loadThread])

  useEffect(() => {
    if (searchParams.get('offer') === '1' && item?.status === 'available' && !loading) {
      setOfferSheet({ open: true, mode: 'offer', offer: null })
      searchParams.delete('offer')
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, setSearchParams, item?.status, loading])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  useEffect(() => {
    if (!supabase || !id || !user?.id) return undefined

    const channel = supabase
      .channel(`chat-${id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${id}`,
        },
        async (payload) => {
          const incoming = payload.new
          if (!incoming) return
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming],
          )
          if (incoming.sender_id !== user.id) {
            await markConversationRead(id)
            refreshUnread()
          }
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'offers',
          filter: `conversation_id=eq.${id}`,
        },
        (payload) => {
          const updated = payload.new
          if (!updated) return
          setOffers((prev) => {
            const exists = prev.some((o) => o.id === updated.id)
            return exists
              ? prev.map((o) => (o.id === updated.id ? updated : o))
              : [...prev, updated]
          })
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [id, user?.id, refreshUnread])

  useEffect(() => {
    if (!supabase || !item?.id) return undefined

    const itemChannel = supabase
      .channel(`chat-item-${item.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'items',
          filter: `id=eq.${item.id}`,
        },
        (payload) => {
          if (payload.new) {
            setItem((prev) => ({ ...prev, ...payload.new }))
          }
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(itemChannel)
    }
  }, [item?.id])

  async function handleSend(event) {
    event.preventDefault()
    setSendError('')
    const clean = text.trim()
    if (!clean) return
    if (clean.length > MAX_MESSAGE_LEN) {
      setSendError(`Message must stay under ${MAX_MESSAGE_LEN} characters.`)
      return
    }
    if (isBlocked) {
      setSendError('This account has been blocked.')
      return
    }

    setSending(true)
    try {
      const created = await sendTextMessage({
        conversationId: id,
        senderId: user.id,
        body: clean,
      })
      setMessages((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [...prev, created],
      )
      setText('')
    } catch (err) {
      setSendError(err.message || 'Could not send message.')
    } finally {
      setSending(false)
    }
  }

  async function handleOfferSubmit({ amount, note }) {
    setOfferBusy(true)
    try {
      if (offerSheet.mode === 'counter' && offerSheet.offer) {
        await counterOffer({ offerId: offerSheet.offer.id, amount, note })
        setToast({ type: 'success', message: 'Counter offer sent.' })
      } else {
        await makeOffer({ conversationId: id, amount, note })
        setToast({ type: 'success', message: 'Offer sent.' })
      }
      setOfferSheet({ open: false, mode: 'offer', offer: null })
      const nextOffers = await fetchConversationOffers(id)
      setOffers(nextOffers)
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Could not send offer.' })
    } finally {
      setOfferBusy(false)
    }
  }

  async function handleAccept(offer) {
    setOfferBusy(true)
    try {
      await acceptOffer(offer.id)
      await loadThread()
      setToast({ type: 'success', message: 'Offer accepted. Item reserved.' })
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Could not accept offer.' })
    } finally {
      setOfferBusy(false)
    }
  }

  async function handleReject(offer) {
    setOfferBusy(true)
    try {
      await rejectOffer(offer.id)
      const nextOffers = await fetchConversationOffers(id)
      setOffers(nextOffers)
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Could not update offer.' })
    } finally {
      setOfferBusy(false)
    }
  }

  async function handleConfirmedAction() {
    if (!confirmAction || !item) return
    setOfferBusy(true)
    try {
      if (confirmAction === 'cancel') {
        await cancelReservation(item.id)
        setToast({ type: 'success', message: 'Reservation cancelled.' })
      } else if (confirmAction === 'taken') {
        await markTaken(item.id)
        setToast({ type: 'success', message: 'Marked as taken.' })
      }
      setConfirmAction(null)
      await loadThread()
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Action failed.' })
    } finally {
      setOfferBusy(false)
    }
  }

  if (loading) return <Spinner centered label="Loading conversation" />

  if (error) {
    return (
      <section className="container" style={{ paddingBlock: '24px' }}>
        <EmptyState
          title="Could not open chat"
          body={error}
          action={
            <Button variant="primary" onClick={loadThread}>
              Retry
            </Button>
          }
        />
      </section>
    )
  }

  if (!conversation) {
    return (
      <section className="container" style={{ paddingBlock: '24px' }}>
        <EmptyState
          title="Conversation not found"
          body="You do not have access to this conversation."
          action={
            <Link to="/chats" className="btn btn-primary">
              Back to chats
            </Link>
          }
        />
      </section>
    )
  }

  const offersMap = Object.fromEntries(offers.map((o) => [o.id, o]))
  const hasPendingOffer = offers.some((o) => o.status === 'pending')
  const itemAvailable = item?.status === 'available'
  const isOwner = user?.id === conversation.owner_id
  const isReservedHere =
    item?.status === 'reserved' && item?.reserved_for === conversation.seeker_id
  const isReservedElsewhere =
    item?.status === 'reserved' && item?.reserved_for !== conversation.seeker_id
  const itemClosed = item?.status === 'taken' || item?.status === 'removed'
  const thumb = item?.photos?.[0]
  const offerButtonLabel =
    item?.listing_type === 'free'
      ? 'Request item'
      : item?.listing_type === 'swap'
        ? 'Propose swap'
        : 'Make an offer'

  return (
    <div className="chat-page">
      <div className="chat-top">
        <div className="container chat-top-inner">
          <div className="chat-peer-row">
            <div className="chat-peer-left">
              <Link to="/chats" className="chat-back-btn" aria-label="Back to chats">
                <ArrowLeft size={20} aria-hidden="true" />
              </Link>
              <Link to={`/users/${otherUser?.id}`} className="chat-peer-link">
                {otherUser?.full_name || 'Student'}
              </Link>
            </div>
          </div>

          <p className="chat-retention-note">
            Messages are deleted 7 days after the last message.
          </p>

          {item ? (
            <Link to={`/items/${item.id}`} className="chat-item-bar">
              <div className="chat-item-thumb">
                {thumb ? (
                  <img src={thumb} alt={item.title} />
                ) : (
                  <Package size={18} aria-hidden="true" />
                )}
              </div>
              <div className="chat-item-info">
                <span className="chat-item-title">{item.title}</span>
                <span className="chat-item-badges">
                  <TypeBadge type={item.listing_type} price={item.price} />
                  {item.status !== 'available' ? (
                    <StatusBadge status={item.status} />
                  ) : null}
                </span>
              </div>
            </Link>
          ) : null}
        </div>
      </div>

      <div className="chat-messages-scroll">
        <div className="container chat-messages-list">
          {messages.length === 0 ? (
            <p className="chat-empty-hint">
              No messages yet. Say hello to arrange a campus meetup.
            </p>
          ) : (
            messages.map((msg) => {
              const linkedOffer = msg.offer_id ? offersMap[msg.offer_id] : null
              if (msg.kind === 'offer' && linkedOffer) {
                return (
                  <OfferCard
                    key={msg.id}
                    offer={linkedOffer}
                    listingType={item?.listing_type}
                    isOwn={linkedOffer.from_user === user?.id}
                    senderName={otherUser?.full_name || 'Student'}
                    itemAvailable={itemAvailable}
                    busy={offerBusy}
                    onAccept={handleAccept}
                    onCounter={(o) =>
                      setOfferSheet({ open: true, mode: 'counter', offer: o })
                    }
                    onReject={handleReject}
                  />
                )
              }
              return (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isOwn={msg.sender_id === user?.id}
                />
              )
            })
          )}
          <div ref={endRef} />
        </div>
      </div>

      {itemAvailable && !hasPendingOffer && !isBlocked ? (
        <div className="chat-action-strip">
          <div className="container chat-action-strip-inner">
            <span className="chat-action-text">Ready to agree on a deal?</span>
            <Button
              variant="secondary"
              disabled={offerBusy}
              onClick={() => setOfferSheet({ open: true, mode: 'offer', offer: null })}
            >
              {offerButtonLabel}
            </Button>
          </div>
        </div>
      ) : isReservedHere ? (
        <div className="chat-action-strip">
          <div className="container chat-action-strip-inner">
            <span className="chat-action-text">
              {isOwner
                ? `Reserved for ${otherUser?.full_name || 'buyer'}`
                : 'Reserved for you'}
            </span>
            <div className="chat-action-buttons">
              {isOwner ? (
                <Button
                  variant="primary"
                  disabled={offerBusy}
                  onClick={() => setConfirmAction('taken')}
                >
                  Mark as taken
                </Button>
              ) : null}
              <Button
                variant="secondary"
                disabled={offerBusy}
                onClick={() => setConfirmAction('cancel')}
              >
                Cancel reservation
              </Button>
            </div>
          </div>
        </div>
      ) : isReservedElsewhere ? (
        <div className="chat-action-strip">
          <div className="container chat-action-strip-inner">
            <span className="chat-action-text">
              This item is reserved for someone else.
            </span>
          </div>
        </div>
      ) : item?.status === 'taken' &&
        (user?.id === item.owner_id || user?.id === item.taken_by) &&
        !alreadyReviewed ? (
        <div className="chat-action-strip">
          <div className="container chat-action-strip-inner">
            <span className="chat-action-text">Handover complete.</span>
            <Button variant="primary" onClick={() => setReviewOpen(true)}>
              Rate deal
            </Button>
          </div>
        </div>
      ) : null}

      <div className="chat-composer-bar">
        <div className="container">
          <form className="chat-composer-form" onSubmit={handleSend}>
            <label htmlFor={inputId} className="sr-only">
              Message
            </label>
            <input
              id={inputId}
              type="text"
              className="chat-composer-input"
              placeholder={
                itemClosed
                  ? 'This conversation is closed'
                  : isBlocked
                    ? 'This account has been blocked'
                    : 'Write a message...'
              }
              maxLength={MAX_MESSAGE_LEN}
              value={text}
              disabled={sending || itemClosed || isBlocked}
              onChange={(event) => setText(event.target.value)}
            />
            <button
              type="submit"
              className="chat-send-btn"
              aria-label="Send message"
              disabled={sending || itemClosed || isBlocked || !text.trim()}
            >
              <Send size={18} aria-hidden="true" />
            </button>
          </form>
          {sendError ? (
            <p className="chat-composer-error" role="alert">
              {sendError}
            </p>
          ) : null}
        </div>
      </div>

      <OfferSheet
        open={offerSheet.open}
        mode={offerSheet.mode}
        listingType={item?.listing_type || 'sell'}
        initialAmount={offerSheet.offer?.amount || item?.price || ''}
        busy={offerBusy}
        onClose={() => setOfferSheet({ open: false, mode: 'offer', offer: null })}
        onSubmit={handleOfferSubmit}
      />

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction === 'taken'
            ? 'Mark item as taken?'
            : 'Cancel reservation?'
        }
        message={
          confirmAction === 'taken'
            ? 'Confirm that you handed over the item on campus.'
            : 'The item will become available for other students again.'
        }
        confirmLabel={confirmAction === 'taken' ? 'Mark taken' : 'Cancel reservation'}
        destructive={confirmAction === 'cancel'}
        busy={offerBusy}
        onConfirm={handleConfirmedAction}
        onCancel={() => setConfirmAction(null)}
      />

      <ReviewSheet
        open={reviewOpen}
        itemId={item?.id}
        itemTitle={item?.title}
        onClose={() => setReviewOpen(false)}
        onSubmitted={() => {
          setAlreadyReviewed(true)
          setToast({ type: 'success', message: 'Rating submitted.' })
        }}
      />

      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  )
}
