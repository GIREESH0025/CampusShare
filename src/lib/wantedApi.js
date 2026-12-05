import { supabase } from './supabase.js'

export async function fetchWantedPosts({ isAuthenticated = false, userId = null, category = 'All' } = {}) {
  if (!supabase) return []

  if (!isAuthenticated) {
    const { data, error } = await supabase.rpc('get_public_wanted_posts', {
      p_category: category || 'All',
    })
    if (error) throw new Error(error.message || 'Could not load wanted board.')
    return data || []
  }

  let query = supabase
    .from('wanted_posts')
    .select('*')
    .order('created_at', { ascending: false })

  if (userId) {
    query = query.or(`status.eq.open,user_id.eq.${userId}`)
  } else {
    query = query.eq('status', 'open')
  }

  if (category && category !== 'All') {
    query = query.eq('category', category)
  }

  const { data, error } = await query
  if (error) throw new Error(error.message || 'Could not load wanted board.')

  const rows = data || []
  if (!rows.length) return rows

  const userIds = [...new Set(rows.map((p) => p.user_id).filter(Boolean))]
  if (!userIds.length) return rows

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', userIds)

  const nameMap = Object.fromEntries((profiles || []).map((p) => [p.id, p.full_name]))
  return rows.map((row) => ({
    ...row,
    poster_name: nameMap[row.user_id] || 'Student',
  }))
}

export async function createWantedPost({ userId, title, category, neededBy, note }) {
  if (!supabase || !userId) {
    throw new Error('Supabase is not connected yet.')
  }

  const { data, error } = await supabase
    .from('wanted_posts')
    .insert({
      user_id: userId,
      title: title.trim(),
      category,
      needed_by: neededBy || null,
      note: note.trim(),
      status: 'open',
    })
    .select()
    .single()

  if (error) throw new Error(error.message || 'Could not post request.')
  return data
}

export async function updateWantedStatus({ userId, postId, status }) {
  if (!supabase || !userId) {
    throw new Error('Supabase is not connected yet.')
  }

  const { data, error } = await supabase
    .from('wanted_posts')
    .update({ status })
    .eq('id', postId)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw new Error(error.message || 'Could not update post.')
  return data
}

export async function startWantedConversation(wantedId) {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const { data, error } = await supabase.rpc('start_wanted_conversation', {
    p_wanted_id: wantedId,
  })
  if (error) throw new Error(error.message || 'Could not start chat.')
  return data
}
