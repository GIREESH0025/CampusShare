import { supabase } from './supabase.js'

export async function fetchMyListings(userId) {
  if (!supabase || !userId) return []
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .eq('owner_id', userId)
    .neq('status', 'removed')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message || 'Could not load your listings.')
  return data || []
}

export async function fetchMyDeals(userId) {
  if (!supabase || !userId) return []
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .or(`reserved_for.eq.${userId},taken_by.eq.${userId}`)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message || 'Could not load your deals.')
  return data || []
}

export async function fetchReviewsForUser(userId) {
  if (!supabase || !userId) return []
  const { data, error } = await supabase
    .from('reviews')
    .select('id, item_id, reviewer_id, rating, comment, created_at')
    .eq('reviewee_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message || 'Could not load reviews.')
  const rows = data || []
  if (!rows.length) return []

  const reviewerIds = [...new Set(rows.map((r) => r.reviewer_id))]
  const { data: reviewers } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', reviewerIds)

  const nameMap = Object.fromEntries((reviewers || []).map((p) => [p.id, p.full_name]))
  return rows.map((row) => ({
    ...row,
    reviewer_name: nameMap[row.reviewer_id] || 'Student',
  }))
}

export async function fetchPublicProfileData(userId) {
  if (!supabase) {
    throw new Error('Supabase is not connected yet.')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name, year, department, residence, rating_avg, rating_count, created_at')
    .eq('id', userId)
    .maybeSingle()

  if (profileError) throw new Error(profileError.message || 'Could not load profile.')
  if (!profile) return null

  const { data: items, error: itemsError } = await supabase
    .from('items')
    .select('*')
    .eq('owner_id', userId)
    .in('status', ['available', 'reserved'])
    .order('created_at', { ascending: false })

  if (itemsError) throw new Error(itemsError.message || 'Could not load user listings.')

  const reviews = await fetchReviewsForUser(userId)
  return { profile, items: items || [], reviews }
}

export async function updateMyProfile(userId, values) {
  if (!supabase || !userId) {
    throw new Error('Supabase is not connected yet.')
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: values.full_name,
      year: values.year,
      department: values.department,
      residence: values.residence,
    })
    .eq('id', userId)
    .select()
    .single()

  if (error) throw new Error(error.message || 'Could not update profile.')
  return data
}
