import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext.jsx'
import { isConversationUnread } from '../lib/chatApi.js'
import { supabase } from '../lib/supabase.js'

const UnreadContext = createContext({
  hasUnreadChats: false,
  unreadNotifCount: 0,
  refreshUnread: () => {},
})

export function UnreadProvider({ children }) {
  const { user } = useAuth()
  const [hasUnreadChats, setHasUnreadChats] = useState(false)
  const [unreadNotifCount, setUnreadNotifCount] = useState(0)

  const refreshUnread = useCallback(async () => {
    if (!supabase || !user?.id) {
      setHasUnreadChats(false)
      setUnreadNotifCount(0)
      return
    }

    const [{ data: convs, error: convErr }, { count, error: notifErr }] =
      await Promise.all([
        supabase
          .from('conversations')
          .select(
            'id, owner_id, seeker_id, last_message_at, last_message_sender_id, owner_last_read_at, seeker_last_read_at',
          )
          .or(`owner_id.eq.${user.id},seeker_id.eq.${user.id}`),
        supabase
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('is_read', false),
      ])

    if (!convErr) {
      setHasUnreadChats((convs || []).some((conv) => isConversationUnread(conv, user.id)))
    }
    if (!notifErr) {
      setUnreadNotifCount(count || 0)
    }
  }, [user?.id])

  useEffect(() => {
    refreshUnread()
  }, [refreshUnread])

  useEffect(() => {
    if (!supabase || !user?.id) return undefined

    const channel = supabase
      .channel(`unread-all-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversations' },
        () => refreshUnread(),
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        () => refreshUnread(),
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user?.id, refreshUnread])

  return (
    <UnreadContext.Provider
      value={{ hasUnreadChats, unreadNotifCount, refreshUnread }}
    >
      {children}
    </UnreadContext.Provider>
  )
}

export function useUnread() {
  return useContext(UnreadContext)
}
