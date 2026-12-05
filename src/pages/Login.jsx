import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { PublicHeader } from '../components/PublicHeader.jsx'
import { PublicFooter } from '../components/PublicFooter.jsx'
import { Button } from '../components/Button.jsx'
import { Spinner } from '../components/Spinner.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { supabase } from '../lib/supabase.js'
import { consumeNextPath, getSafeNextPath, saveNextPath } from '../lib/authRedirect.js'
import './Login.css'

export function Login() {
  const {
    isConfigured,
    user,
    profile,
    profileComplete,
    profileError,
    isBlocked,
    loading,
    refreshProfile,
    signOut,
  } = useAuth()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()

  const [googleBusy, setGoogleBusy] = useState(false)
  const [error, setError] = useState('')

  const requestedNext = searchParams.get('next') || location.state?.from || ''

  useEffect(() => {
    if (requestedNext) {
      saveNextPath(requestedNext)
    }
  }, [requestedNext])

  useEffect(() => {
    if (loading || !user || isBlocked || profileError) return

    if (!profile || !profileComplete) {
      navigate('/onboarding', { replace: true })
      return
    }

    const nextPath = requestedNext ? getSafeNextPath(requestedNext) : consumeNextPath('/home')
    navigate(nextPath, { replace: true })
  }, [loading, user, profile, profileComplete, profileError, isBlocked, requestedNext, navigate])

  async function handleGoogleSignIn() {
    setError('')
    if (!supabase) {
      setError('Sign-in is not configured yet. Add Supabase keys in .env first.')
      return
    }

    if (requestedNext) {
      saveNextPath(requestedNext)
    }

    setGoogleBusy(true)
    const redirectTo = `${window.location.origin}/login`
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    })

    if (oauthError) {
      setGoogleBusy(false)
      setError(oauthError.message || 'Could not start Google sign-in.')
    }
  }

  if (loading) {
    return (
      <div className="public-page">
        <PublicHeader />
        <main className="login-main">
          <Spinner centered label="Checking your session" />
        </main>
        <PublicFooter />
      </div>
    )
  }

  if (user && isBlocked) {
    return (
      <div className="public-page">
        <PublicHeader />
        <main className="login-main">
          <div className="container">
            <section className="login-card">
              <h1 className="login-title">This account has been blocked</h1>
              <p className="login-subtitle">
                You cannot list items, chat, or make offers with this account.
              </p>
              <Button variant="secondary" fullWidth onClick={signOut}>
                Sign out
              </Button>
            </section>
          </div>
        </main>
        <PublicFooter />
      </div>
    )
  }

  return (
    <div className="public-page">
      <PublicHeader />
      <main className="login-main">
        <div className="container">
          <section className="login-card" aria-labelledby="login-heading">
            <div>
              <h1 id="login-heading" className="login-title">
                Sign in to CampusShare
              </h1>
              <p className="login-subtitle">
                Sign in to view item details, chat, or post a listing.
              </p>
            </div>

            {!isConfigured ? (
              <p className="login-notice">
                Supabase is not connected yet. Sign-in will activate once `.env` is configured.
              </p>
            ) : null}

            {error || profileError ? (
              <p className="login-error" role="alert">
                {error || profileError}
              </p>
            ) : null}

            {user && profileError ? (
              <Button variant="secondary" fullWidth onClick={refreshProfile}>
                Retry loading profile
              </Button>
            ) : null}

            <Button
              variant="primary"
              fullWidth
              disabled={googleBusy}
              onClick={handleGoogleSignIn}
            >
              {googleBusy ? 'Opening Google...' : 'Continue with Google'}
            </Button>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  )
}
