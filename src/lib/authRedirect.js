const NEXT_KEY = 'campusshare_next_path'

export function getSafeNextPath(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return '/home'
  const trimmed = rawPath.trim()
  // Reject external URLs, protocol-relative paths, or auth loop paths
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/home'
  if (trimmed.startsWith('/login') || trimmed.startsWith('/onboarding')) return '/home'
  return trimmed
}

export function saveNextPath(rawPath) {
  const safe = getSafeNextPath(rawPath)
  try {
    sessionStorage.setItem(NEXT_KEY, safe)
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export function consumeNextPath(fallback = '/home') {
  try {
    const stored = sessionStorage.getItem(NEXT_KEY)
    sessionStorage.removeItem(NEXT_KEY)
    return stored ? getSafeNextPath(stored) : getSafeNextPath(fallback)
  } catch {
    return getSafeNextPath(fallback)
  }
}
