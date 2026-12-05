import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { PublicHeader } from '../components/PublicHeader.jsx'
import { PublicFooter } from '../components/PublicFooter.jsx'
import { Button } from '../components/Button.jsx'
import { Field } from '../components/Field.jsx'
import { OtpCodeInput } from '../components/OtpCodeInput.jsx'
import { Spinner } from '../components/Spinner.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { supabase } from '../lib/supabase.js'
import { consumeNextPath, getSafeNextPath, saveNextPath } from '../lib/authRedirect.js'
import './Login.css'

const RESEND_SECONDS = 60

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
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [codeSentTo, setCodeSentTo] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [sendBusy, setSendBusy] = useState(false)
  const [verifyBusy, setVerifyBusy] = useState(false)
  const [error, setError] = useState('')
  const [statusNote, setStatusNote] = useState('')

  const requestedNext = searchParams.get('next') || location.state?.from || ''

  useEffect(() => {
    if (requestedNext) {
      saveNextPath(requestedNext)
    }
  }, [requestedNext])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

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
    setStatusNote('')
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

  async function handleSendCode(event) {
    event?.preventDefault()
    setError('')
    setStatusNote('')

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address.')
      return
    }

    if (!supabase) {
      setError('Sign-in is not configured yet. Add Supabase keys in .env first.')
      return
    }

    setSendBusy(true)
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: true,
      },
    })
    setSendBusy(false)

    if (otpError) {
      setError(otpError.message || 'Could not send login code.')
      return
    }

    setCodeSentTo(cleanEmail)
    setCooldown(RESEND_SECONDS)
    setStatusNote(`6-digit code sent to ${cleanEmail}. It expires in 10 minutes.`)
  }

  async function handleVerifyCode(event) {
    event.preventDefault()
    setError('')

    const targetEmail = (codeSentTo || email).trim().toLowerCase()
    const cleanCode = code.replace(/\D/g, '')

    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setError('Enter your email address first.')
      return
    }
    if (cleanCode.length !== 6) {
      setError('Enter the 6-digit code from your email.')
      return
    }
    if (!supabase) {
      setError('Sign-in is not configured yet. Add Supabase keys in .env first.')
      return
    }

    setVerifyBusy(true)
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: targetEmail,
      token: cleanCode,
      type: 'email',
    })
    setVerifyBusy(false)

    if (verifyError) {
      setError('Invalid or expired code. Check the digits or request a new code.')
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
                Sign in
              </h1>
              <p className="login-subtitle">
                Use Google or a 6-digit email code.
              </p>
            </div>

            {!isConfigured ? (
              <p className="login-notice">
                Supabase is not connected yet. Add keys in `.env` to enable sign-in.
              </p>
            ) : null}

            {statusNote ? <p className="login-notice">{statusNote}</p> : null}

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
              disabled={googleBusy || sendBusy || verifyBusy}
              onClick={handleGoogleSignIn}
            >
              {googleBusy ? 'Opening Google...' : 'Continue with Google'}
            </Button>

            <div className="login-divider" role="separator">
              <span>or</span>
            </div>

            <form className="login-form" onSubmit={handleSendCode} noValidate>
              <div className="login-email-row">
                <Field
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={sendBusy || verifyBusy}
                />
                <Button
                  type="submit"
                  variant="secondary"
                  fullWidth
                  disabled={sendBusy || verifyBusy || cooldown > 0}
                >
                  {sendBusy
                    ? 'Sending...'
                    : cooldown > 0
                      ? `Resend code (${cooldown}s)`
                      : codeSentTo
                        ? 'Resend code'
                        : 'Send code'}
                </Button>
              </div>
            </form>

            <form className="login-form" onSubmit={handleVerifyCode} noValidate>
              <OtpCodeInput
                value={code}
                onChange={setCode}
                disabled={verifyBusy}
                hasError={Boolean(error && code.length > 0)}
              />
              <Button
                type="submit"
                variant="primary"
                fullWidth
                disabled={verifyBusy || code.replace(/\D/g, '').length !== 6}
              >
                {verifyBusy ? 'Checking code...' : 'Verify code'}
              </Button>
            </form>
          </section>
        </div>
      </main>
      <PublicFooter />
    </div>
  )
}
