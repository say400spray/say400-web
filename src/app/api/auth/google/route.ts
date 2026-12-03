import { NextResponse } from 'next/server'

import { GOOGLE_STATE_COOKIE, googleSignInEnabled, startGoogleSignIn } from '@/lib/googleAuth'
import { safePath, siteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

/**
 * GET /api/auth/google?mode=login|signup&next=/checkout… → Google's account chooser.
 * From the Log in page (mode=login) only existing customers get in; Join (mode=signup) creates.
 */
export function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const next = safePath(params.get('next') ?? '', '')
  const mode = params.get('mode') === 'signup' ? 'signup' : 'login'
  if (!googleSignInEnabled()) return NextResponse.redirect(`${siteUrl()}/login`)

  const { state, verifier, url } = startGoogleSignIn()
  const response = NextResponse.redirect(url)
  // remembered for the way back: proves the answer is for this browser, and where to go after
  response.cookies.set(GOOGLE_STATE_COOKIE, JSON.stringify({ state, verifier, next, mode }), {
    httpOnly: true,
    secure: siteUrl().startsWith('https://'),
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10,
  })
  return response
}
