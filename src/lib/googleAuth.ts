/**
 * "Continue with Google" for customers (OAuth 2.0 authorization code flow with PKCE).
 *
 * Google only tells us who the person is (name, verified email). We find the customer with that
 * email, or create one, and keep them logged in with our own signed session cookie, which the
 * Customers collection accepts next to the normal email + password login (auth strategy below).
 *
 * Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (Google Cloud → Google Auth Platform → Clients)
 * with the redirect URI <site>/api/auth/google/callback. Without them the button is not shown.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto'
import type { AuthStrategy } from 'payload'

import { siteUrl } from './site'

export const GOOGLE_SESSION_COOKIE = 'say400-google'
export const GOOGLE_STATE_COOKIE = 'say400-google-state'
/** Same lifetime as the email + password login (Customers → tokenExpiration). */
export const GOOGLE_SESSION_SECONDS = 60 * 60 * 24 * 30

export const googleSignInEnabled = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)

export const googleRedirectUri = () => `${siteUrl()}/api/auth/google/callback`

const base64url = (buf: Buffer) => buf.toString('base64url')

/** A random state and PKCE verifier, and the Google sign-in address that uses them. */
export function startGoogleSignIn() {
  const state = base64url(randomBytes(24))
  const verifier = base64url(randomBytes(48))
  const challenge = base64url(createHash('sha256').update(verifier).digest())
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: googleRedirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString()
  return { state, verifier, url: url.toString() }
}

export interface GoogleProfile {
  sub: string
  email: string
  email_verified: boolean
  given_name?: string
  family_name?: string
  name?: string
}

/** Swaps the code from Google for the person's profile, straight from Google over HTTPS. */
export async function finishGoogleSignIn(code: string, verifier: string): Promise<GoogleProfile> {
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      code_verifier: verifier,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(),
      grant_type: 'authorization_code',
    }),
    signal: AbortSignal.timeout(10000),
  })
  if (!tokenRes.ok) throw new Error(`Google token exchange failed: ${tokenRes.status}`)
  const { access_token } = (await tokenRes.json()) as { access_token?: string }
  if (!access_token) throw new Error('Google returned no access token')

  const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${access_token}` },
    signal: AbortSignal.timeout(10000),
  })
  if (!profileRes.ok) throw new Error(`Google profile request failed: ${profileRes.status}`)
  return (await profileRes.json()) as GoogleProfile
}

// ── session cookie: "<customer id>.<expiry>.<signature>", signed with PAYLOAD_SECRET ──

const sign = (value: string) =>
  createHmac('sha256', `google-session:${process.env.PAYLOAD_SECRET}`)
    .update(value)
    .digest('base64url')

export function googleSessionValue(customerId: number | string) {
  const value = `${customerId}.${Math.floor(Date.now() / 1000) + GOOGLE_SESSION_SECONDS}`
  return `${value}.${sign(value)}`
}

/** The customer id in a valid, unexpired session cookie, or null. */
export function readGoogleSession(cookie: string | undefined): string | null {
  const [id, exp, signature] = (cookie ?? '').split('.')
  if (!id || !exp || !signature) return null
  const expected = Buffer.from(sign(`${id}.${exp}`))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  if (Number(exp) < Date.now() / 1000) return null
  return id
}

/** Lets Payload treat a valid Google session cookie as a logged-in customer. */
export const googleSessionStrategy: AuthStrategy = {
  name: 'google-session',
  authenticate: async ({ headers, payload }) => {
    const cookie = headers
      .get('cookie')
      ?.split(/;\s*/)
      .find((c) => c.startsWith(`${GOOGLE_SESSION_COOKIE}=`))
      ?.slice(GOOGLE_SESSION_COOKIE.length + 1)
    const id = readGoogleSession(cookie && decodeURIComponent(cookie))
    if (!id) return { user: null }
    const customer = await payload
      .findByID({ collection: 'customers', id, depth: 0, disableErrors: true })
      .catch(() => null)
    return { user: customer ? { ...customer, collection: 'customers' as const } : null }
  },
}
