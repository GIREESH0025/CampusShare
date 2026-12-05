import { supabase } from './supabase.js'

export function isConversationUnread(conversation, userId) {
  if (!conversation || !userId) return false
  if (!conversation.last_message_sender_id) return false
  if (conversation.last_message_sender_id === userId) return false

  const lastReadAt =
    conversation.owner_id === userId
      ? conversation.owner_last_read_at
      : conversation.seeker_last_read_at

  if (!lastReadAt) return true
  return new Date(conversation.last_message_at) > new Date(lastReadAt)
}

export async function startConversation(itemId) {
  if (!supabase) {
    throw new Error('Supabase is not connected yet.')
  }

  const { data, error } = await supabase.rpc('start_conversation', {
    p_item_id: itemId,
  })

  if (error) {
    throw new Error(error.message || 'Could not start chat.')
  }
  return data
}

export async function fetchInboxConversations(userId) {
  if (!supabase || !userId) return []

  const { data: conversations, error } = await supabase
    .from('conversations')
    .select('*')
    .or(`owner_id.eq.${userId},seeker_id.eq.${userId}`)
    .order('last_message_at', { ascending: false })

  if (error) {
    throw new Error(error.message || 'Could not load chats.')
  }

  const rows = conversations || []
  if (!rows.length) return []

  const itemIds = [...new Set(rows.map((c) => c.item_id))]
  const otherIds = [
    ...new Set(rows.map((c) => (c.owner_id === userId ? c.seeker_id : c.owner_id))),
  ]

  const [{ data: items }, { data: profiles }] = await Promise.all([
    supabase
      .from('items')
      .select('id, title, listing_type, price, status, photos')
      .in('id', itemIds),
    supabase.from('profiles').select('id, full_name').in('id', otherIds),
  ])

  const itemMap = Object.fromEntries((items || []).map((item) => [item.id, item]))
  const profileMap = Object.fromEntries((profiles || []).map((p) => [p.id, p]))

  return rows.map((conv) => {
    const otherId = conv.owner_id === userId ? conv.seeker_id : conv.owner_id
    return {
      ...conv,
      item: itemMap[conv.item_id] || null,
      otherUser: profileMap[otherId] || { id: otherId, full_name: 'Student' },
      unread: isConversationUnread(conv, userId),
    }
  })
}

export async function fetchChatThread(conversationId, userId) {
  if (!supabase) {
    throw new Error('Supabase is not connected yet.')
  }

  const { data: conversation, error: convError } = await supabase
    .from('conversations')
    .select('*')
    .eq('id', conversationId)
    .maybeSingle()

  if (convError) throw new Error(convError.message || 'Could not load conversation.')
  if (!conversation) return null

  const otherId =
    conversation.owner_id === userId ? conversation.seeker_id : conversation.owner_id

  const [{ data: item }, { data: otherUser }, { data: messages, error: msgError }] =
    await Promise.all([
      supabase
        .from('items')
        .select('id, owner_id, title, listing_type, price, swap_wanted, status, reserved_for, photos')
        .eq('id', conversation.item_id)
        .maybeSingle(),
      supabase
        .from('profiles')
        .select('id, full_name, year, department')
        .eq('id', otherId)
        .maybeSingle(),
      supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true }),
    ])

  if (msgError) throw new Error(msgError.message || 'Could not load messages.')

  return {
    conversation,
    item: item || null,
    otherUser: otherUser || { id: otherId, full_name: 'Student' },
    messages: messages || [],
  }
}

export async function sendTextMessage({ conversationId, senderId, body }) {
  if (!supabase) {
    throw new Error('Supabase is not connected yet.')
  }

  const cleanBody = body.trim()
  if (!cleanBody || cleanBody.length > 1000) {
    throw new Error('Message must be 1 to 1000 characters.')
  }

  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      kind: 'text',
      body: cleanBody,
    })
    .select()
    .single()

  if (error) {
    throw new Error(error.message || 'Could not send message.')
  }
  return data
}

export async function markConversationRead(conversationId) {
  if (!supabase || !conversationId) return
  await supabase.rpc('mark_conversation_read', { p_conversation_id: conversationId })
}
