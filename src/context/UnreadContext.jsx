import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext.jsx'
import { isConversationUnread } from '../lib/chatApi.js'
import { supabase } from '../lib/supabase.js'

const UnreadContext = createContext({
  hasUnreadChats: false,
  refreshUnread: () => {},
})

export function UnreadProvider({ children }) {
  const { user } = useAuth()
  const [hasUnreadChats, setHasUnreadChats] = useState(false)

  const refreshUnread = useCallback(async () => {
    if (!supabase || !user?.id) {
      setHasUnreadChats(false)
      return
    }

    const { data, error } = await supabase
      .from('conversations')
      .select(
        'id, owner_id, seeker_id, last_message_at, last_message_sender_id, owner_last_read_at, seeker_last_read_at',
      )
      .or(`owner_id.eq.${user.id},seeker_id.eq.${user.id}`)

    if (error) return
    const unread = (data || []).some((conv) => isConversationUnread(conv, user.id))
    setHasUnreadChats(unread)
  }, [user?.id])

  useEffect(() => {
    refreshUnread()
  }, [refreshUnread])

  useEffect(() => {
    if (!supabase || !user?.id) return undefined

    const channel = supabase
      .channel(`unread-chats-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversations' },
        () => {
          refreshUnread()
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user?.id, refreshUnread])

  return (
    <UnreadContext.Provider value={{ hasUnreadChats, refreshUnread }}>
      {children}
    </UnreadContext.Provider>
  )
}

export function useUnread() {
  return useContext(UnreadContext)
}
