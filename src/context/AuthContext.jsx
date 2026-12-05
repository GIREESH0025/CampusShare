import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'

const AuthContext = createContext(null)

export function isProfileComplete(profile) {
  if (!profile) return false
  return Boolean(
    profile.full_name?.trim().length >= 2 &&
      profile.year &&
      profile.department?.trim().length >= 2 &&
      (profile.residence === 'hostel' || profile.residence === 'day_scholar'),
  )
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [profileError, setProfileError] = useState('')

  const loadProfile = useCallback(async (userId) => {
    if (!supabase || !userId) {
      setProfile(null)
      setProfileError('')
      return null
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      setProfileError('Could not load your profile. Please try again.')
      return null
    }

    setProfileError('')
    setProfile(data)
    return data
  }, [])

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return undefined
    }

    let active = true

    async function initAuth() {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (!active) return
        if (error) {
          setSession(null)
          setProfile(null)
          setLoading(false)
          return
        }

        const nextSession = data?.session ?? null
        setSession(nextSession)
        if (nextSession?.user?.id) {
          await loadProfile(nextSession.user.id)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    initAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      if (nextSession?.user?.id) {
        loadProfile(nextSession.user.id)
      } else {
        setProfile(null)
        setProfileError('')
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [loadProfile])

  const refreshProfile = useCallback(async () => {
    if (!session?.user?.id) return null
    return loadProfile(session.user.id)
  }, [session?.user?.id, loadProfile])

  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setSession(null)
    setProfile(null)
    setProfileError('')
  }, [])

  const value = {
    isConfigured: isSupabaseConfigured,
    session,
    user: session?.user ?? null,
    profile,
    profileComplete: isProfileComplete(profile),
    isAdmin: Boolean(profile?.is_admin),
    isBlocked: Boolean(profile?.is_blocked),
    loading,
    profileError,
    refreshProfile,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
