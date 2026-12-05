import { supabase } from './supabase.js'

export async function fetchAdminDashboard() {
  if (!supabase) throw new Error('Supabase is not connected yet.')

  const [statsRes, reportsRes, itemsRes, usersRes] = await Promise.all([
    supabase.rpc('admin_get_stats'),
    supabase.from('reports').select('*').order('created_at', { ascending: false }).limit(100),
    supabase.from('items').select('*').order('created_at', { ascending: false }).limit(100),
    supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(100),
  ])

  if (statsRes.error) throw new Error(statsRes.error.message || 'Could not load stats.')
  if (reportsRes.error) throw new Error(reportsRes.error.message || 'Could not load reports.')
  if (itemsRes.error) throw new Error(itemsRes.error.message || 'Could not load listings.')
  if (usersRes.error) throw new Error(usersRes.error.message || 'Could not load users.')

  const users = usersRes.data || []
  const items = itemsRes.data || []
  const reports = reportsRes.data || []

  const wantedIds = [
    ...new Set(reports.filter((r) => r.target_type === 'wanted').map((r) => r.target_id)),
  ]
  const { data: wantedRows } = wantedIds.length
    ? await supabase.from('wanted_posts').select('id, user_id, title, status').in('id', wantedIds)
    : { data: [] }

  const userMap = Object.fromEntries(users.map((u) => [u.id, u]))
  const itemMap = Object.fromEntries(items.map((i) => [i.id, i]))
  const wantedMap = Object.fromEntries((wantedRows || []).map((w) => [w.id, w]))

  const enrichedReports = reports.map((rep) => {
    const item = rep.target_type === 'item' ? itemMap[rep.target_id] || null : null
    const wanted = rep.target_type === 'wanted' ? wantedMap[rep.target_id] || null : null
    const targetUserId =
      rep.target_type === 'user'
        ? rep.target_id
        : item
          ? item.owner_id
          : wanted
            ? wanted.user_id
            : null

    return {
      ...rep,
      reporter_name: userMap[rep.reporter_id]?.full_name || 'Student',
      target_item: item,
      target_wanted: wanted,
      target_user: targetUserId ? userMap[targetUserId] || null : null,
      target_user_id: targetUserId,
    }
  })

  const enrichedItems = items.map((item) => ({
    ...item,
    owner_name: userMap[item.owner_id]?.full_name || 'Student',
  }))

  return {
    stats: statsRes.data,
    reports: enrichedReports,
    items: enrichedItems,
    users,
  }
}

export async function adminDismissReport({ reportId, note = '' }) {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const { error } = await supabase.rpc('admin_dismiss_report', {
    p_report_id: reportId,
    p_note: note,
  })
  if (error) throw new Error(error.message || 'Could not dismiss report.')
}

export async function adminRemoveItem({ itemId, reportId = null, note = '' }) {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const { error } = await supabase.rpc('admin_remove_item', {
    p_item_id: itemId,
    p_report_id: reportId,
    p_note: note,
  })
  if (error) throw new Error(error.message || 'Could not remove listing.')
}

export async function adminWarnUser({ userId, reportId = null, note = '' }) {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const { error } = await supabase.rpc('admin_warn_user', {
    p_user_id: userId,
    p_report_id: reportId,
    p_note: note,
  })
  if (error) throw new Error(error.message || 'Could not warn user.')
}

export async function adminBlockUser({
  userId,
  blocked = true,
  reportId = null,
  note = '',
}) {
  if (!supabase) throw new Error('Supabase is not connected yet.')
  const { error } = await supabase.rpc('admin_block_user', {
    p_user_id: userId,
    p_blocked: blocked,
    p_report_id: reportId,
    p_note: note,
  })
  if (error) throw new Error(error.message || 'Could not update user status.')
}
