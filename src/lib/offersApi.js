import { supabase } from './supabase.js'

export async function fetchConversationOffers(conversationId) {
  if (!supabase || !conversationId) return []
  const { data, error } = await supabase
    .from('offers')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })

  if (error) throw new Error(error.message || 'Could not load offers.')
  return data || []
}

export async function makeOffer({ conversationId, amount = null, note = null }) {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const { data, error } = await supabase.rpc('make_offer', {
    p_conversation_id: conversationId,
    p_amount: amount,
    p_note: note,
  })
  if (error) throw new Error(error.message || 'Could not send offer.')
  return data
}

export async function counterOffer({ offerId, amount = null, note = null }) {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const { data, error } = await supabase.rpc('counter_offer', {
    p_offer_id: offerId,
    p_amount: amount,
    p_note: note,
  })
  if (error) throw new Error(error.message || 'Could not send counter offer.')
  return data
}

export async function rejectOffer(offerId) {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const { error } = await supabase.rpc('reject_offer', { p_offer_id: offerId })
  if (error) throw new Error(error.message || 'Could not update offer.')
}

export async function acceptOffer(offerId) {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const { error } = await supabase.rpc('accept_offer', { p_offer_id: offerId })
  if (error) throw new Error(error.message || 'Could not accept offer.')
}

export async function cancelReservation(itemId) {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const { error } = await supabase.rpc('cancel_reservation', { p_item_id: itemId })
  if (error) throw new Error(error.message || 'Could not cancel reservation.')
}

export async function markTaken(itemId) {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const { error } = await supabase.rpc('mark_taken', { p_item_id: itemId })
  if (error) throw new Error(error.message || 'Could not mark item as taken.')
}
