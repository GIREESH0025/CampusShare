import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Button } from './Button.jsx'
import { Spinner } from './Spinner.jsx'
import { useAuth } from '../context/AuthContext.jsx'

function GuardMessage({ title, body, actions }) {
  return (
    <main className="container" style={{ paddingBlock: '32px' }}>
      <section className="empty-state" style={{ maxWidth: '460px', marginInline: 'auto' }}>
        <h1 className="empty-state-title">{title}</h1>
        <p className="empty-state-body">{body}</p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
          {actions}
        </div>
      </section>
    </main>
  )
}

function getBlockedOrErrorView(auth, loadingLabel) {
  if (auth.loading) {
    return <Spinner centered label={loadingLabel} />
  }

  if (auth.user && auth.isBlocked) {
    return (
      <GuardMessage
        title="This account has been blocked"
        body="You cannot list items, chat, or make offers with this account."
        actions={
          <Button variant="secondary" onClick={auth.signOut}>
            Sign out
          </Button>
        }
      />
    )
  }

  if (auth.user && auth.profileError) {
    return (
      <GuardMessage
        title="Could not load your profile"
        body={auth.profileError}
        actions={
          <>
            <Button variant="primary" onClick={auth.refreshProfile}>
              Retry
            </Button>
            <Button variant="secondary" onClick={auth.signOut}>
              Sign out
            </Button>
          </>
        }
      />
    )
  }

  return null
}

export function RequireAuth() {
  const auth = useAuth()
  const location = useLocation()

  const fallback = getBlockedOrErrorView(auth, 'Loading account')
  if (fallback) return fallback

  if (!auth.user) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?next=${next}`} replace />
  }

  if (!auth.profileComplete) {
    return <Navigate to="/onboarding" replace />
  }

  return <Outlet />
}

export function RequireOnboarding() {
  const auth = useAuth()

  const fallback = getBlockedOrErrorView(auth, 'Loading account')
  if (fallback) return fallback

  if (!auth.user) {
    return <Navigate to="/login" replace />
  }

  if (auth.profileComplete) {
    return <Navigate to="/home" replace />
  }

  return <Outlet />
}

export function RequirePublicBrowse() {
  const auth = useAuth()

  const fallback = getBlockedOrErrorView(auth, 'Loading')
  if (fallback) return fallback

  if (auth.user && !auth.profileComplete) {
    return <Navigate to="/onboarding" replace />
  }

  return <Outlet />
}

export function RequireAdmin() {
  const auth = useAuth()
  const location = useLocation()

  const fallback = getBlockedOrErrorView(auth, 'Checking permissions')
  if (fallback) return fallback

  if (!auth.user) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?next=${next}`} replace />
  }

  if (!auth.profileComplete) {
    return <Navigate to="/onboarding" replace />
  }

  if (!auth.isAdmin) {
    return <Navigate to="/home" replace />
  }

  return <Outlet />
}
