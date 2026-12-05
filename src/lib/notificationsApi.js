import { supabase } from './supabase.js'

export function formatNotification(notif) {
  const data = notif?.data || {}

  switch (notif?.type) {
    case 'new_message':
      return {
        title: 'New message',
        body: data.preview || 'Tap to read message',
        to: data.conversation_id ? `/chats/${data.conversation_id}` : '/chats',
      }
    case 'new_offer':
      return {
        title: 'New offer',
        body: data.preview || 'Someone sent an offer',
        to: data.conversation_id ? `/chats/${data.conversation_id}` : '/chats',
      }
    case 'offer_accepted':
      return {
        title: 'Offer accepted',
        body: 'Item is now reserved. Arrange pickup in chat.',
        to: data.conversation_id ? `/chats/${data.conversation_id}` : '/chats',
      }
    case 'offer_rejected':
      return {
        title: 'Offer declined',
        body: 'You can send another offer or message in chat.',
        to: data.conversation_id ? `/chats/${data.conversation_id}` : '/chats',
      }
    case 'offer_countered':
      return {
        title: 'Counter offer',
        body: 'Open chat to accept, counter, or decline.',
        to: data.conversation_id ? `/chats/${data.conversation_id}` : '/chats',
      }
    case 'reservation_cancelled':
      return {
        title: 'Reservation cancelled',
        body: data.title ? `${data.title} is available again.` : 'Item is available again.',
        to: data.item_id ? `/items/${data.item_id}` : '/home',
      }
    case 'item_taken':
      return {
        title: 'Rate your handover',
        body: data.title ? `Leave a rating for ${data.title}.` : 'Leave a rating for this deal.',
        to: data.item_id ? `/items/${data.item_id}` : '/me',
      }
    case 'wanted_response':
      return {
        title: 'Wanted post reply',
        body: 'Another student says they have what you need.',
        to: data.conversation_id ? `/chats/${data.conversation_id}` : '/chats',
      }
    case 'report_outcome':
      return {
        title: 'Report reviewed',
        body: data.outcome || 'An admin reviewed your report.',
        to: null,
      }
    default:
      return {
        title: 'Update',
        body: data.preview || 'Open CampusShare to view.',
        to: null,
      }
  }
}

export async function fetchNotifications(userId) {
  if (!supabase || !userId) return []
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) throw new Error(error.message || 'Could not load notifications.')
  return data || []
}

export async function markNotificationRead(id) {
  if (!supabase || !id) return
  await supabase.from('notifications').update({ is_read: true }).eq('id', id)
}

export async function markAllNotificationsRead(userId) {
  if (!supabase || !userId) return
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false)

  if (error) throw new Error(error.message || 'Could not mark notifications read.')
}
