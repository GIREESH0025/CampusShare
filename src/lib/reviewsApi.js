import { supabase } from './supabase.js'

export async function submitReview({ itemId, rating, comment = '' }) {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const { data, error } = await supabase.rpc('submit_review', {
    p_item_id: itemId,
    p_rating: rating,
    p_comment: comment,
  })
  if (error) throw new Error(error.message || 'Could not submit rating.')
  return data
}

export async function hasUserReviewedItem(itemId, userId) {
  if (!supabase || !itemId || !userId) return false
  const { data, error } = await supabase
    .from('reviews')
    .select('id')
    .eq('item_id', itemId)
    .eq('reviewer_id', userId)
    .maybeSingle()

  if (error) return false
  return Boolean(data)
}

export async function fetchMyReviewedItemIds(userId) {
  if (!supabase || !userId) return new Set()
  const { data, error } = await supabase
    .from('reviews')
    .select('item_id')
    .eq('reviewer_id', userId)

  if (error) return new Set()
  return new Set((data || []).map((row) => row.item_id))
}
