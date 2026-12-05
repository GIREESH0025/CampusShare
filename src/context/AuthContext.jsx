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
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured)
  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')

  const loadProfile = useCallback(async (userId) => {
    if (!supabase || !userId) {
      setProfile(null)
      setProfileError('')
      return null
    }

    setProfileLoading(true)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (error) {
        setProfileError(error.message || 'Could not load your profile. Please try again.')
        return null
      }

      setProfileError('')
      setProfile(data)
      return data
    } finally {
      setProfileLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true)
      return undefined
    }

    let active = true

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return
        setSession(error ? null : (data?.session ?? null))
      })
      .finally(() => {
        if (active) setAuthReady(true)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession ?? null)
      setAuthReady(true)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user?.id || null

  useEffect(() => {
    if (!authReady) return
    if (!userId) {
      setProfile(null)
      setProfileError('')
      setProfileLoading(false)
      return
    }

    loadProfile(userId)
  }, [authReady, userId, loadProfile])

  const refreshProfile = useCallback(async () => {
    if (!userId) return null
    return loadProfile(userId)
  }, [userId, loadProfile])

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
    loading: !authReady || profileLoading,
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
