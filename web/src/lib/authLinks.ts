// Invite and password-reset emails land wherever Supabase's Site URL points.
// Wherever they land, send the person to the page where they choose a password.
export function passwordLinkTarget(pathname: string, hash: string): string | null {
  if (pathname === '/set-password') return null
  const type = new URLSearchParams(hash.replace(/^#/, '')).get('type')
  return type === 'invite' || type === 'recovery' ? '/set-password' : null
}

export function redirectPasswordLinks() {
  const target = passwordLinkTarget(window.location.pathname, window.location.hash)
  if (target) window.history.replaceState(null, '', target + window.location.hash)
}
