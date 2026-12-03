import { randomBytes } from 'crypto'
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

import {
  finishGoogleSignIn,
  GOOGLE_SESSION_COOKIE,
  GOOGLE_SESSION_SECONDS,
  GOOGLE_STATE_COOKIE,
  googleSessionValue,
} from '@/lib/googleAuth'
import { getPayloadClient } from '@/lib/payload'
import { safePath, siteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

const failed = (reason: string) =>
  NextResponse.redirect(`${siteUrl()}/login?google=${encodeURIComponent(reason)}`)

/**
 * Google sends the customer back here. We check the state, get their verified email from Google,
 * then log in the customer with that email, or create one, and keep them logged in.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const jar = await cookies()
  let saved: { state?: string; verifier?: string; next?: string; mode?: string } = {}
  try {
    saved = JSON.parse(jar.get(GOOGLE_STATE_COOKIE)?.value ?? '{}')
  } catch {}
  jar.delete(GOOGLE_STATE_COOKIE)

  if (params.get('error')) return failed('cancelled')
  const code = params.get('code')
  if (!code || !saved.state || !saved.verifier || params.get('state') !== saved.state) {
    return failed('expired')
  }

  const payload = await getPayloadClient()
  let customerId: number
  let created = false
  try {
    const profile = await finishGoogleSignIn(code, saved.verifier)
    if (!profile.email || !profile.email_verified) return failed('unverified')
    const email = profile.email.toLowerCase()

    const { docs } = await payload.find({
      collection: 'customers',
      where: { email: { equals: email } },
      limit: 1,
      depth: 0,
    })
    if (docs[0]) {
      customerId = docs[0].id
    } else if (saved.mode !== 'signup') {
      // from the Log in page: no account yet, so send them to Join instead of creating one
      const next = saved.next ? `&next=${encodeURIComponent(saved.next)}` : ''
      return NextResponse.redirect(`${siteUrl()}/register?google=noaccount${next}`)
    } else {
      const [first, ...rest] = (profile.name ?? '').split(' ')
      const customer = await payload.create({
        collection: 'customers',
        data: {
          email,
          firstName: profile.given_name || first || email.split('@')[0],
          lastName: profile.family_name || rest.join(' ') || '-',
          // they sign in with Google; a random password keeps the email + password door shut
          password: randomBytes(32).toString('base64url'),
          marketingConsent: false,
        },
      })
      customerId = customer.id
      created = true
    }
  } catch (err) {
    payload.logger.error({ err, msg: 'Google sign-in failed' })
    return failed('error')
  }

  const destination = created
    ? `/account?welcome=1${saved.next ? `&next=${encodeURIComponent(saved.next)}` : ''}`
    : safePath(saved.next, '/account')
  const response = NextResponse.redirect(`${siteUrl()}${destination}`)
  response.cookies.set(GOOGLE_SESSION_COOKIE, googleSessionValue(customerId), {
    httpOnly: true,
    secure: siteUrl().startsWith('https://'),
    sameSite: 'lax',
    path: '/',
    maxAge: GOOGLE_SESSION_SECONDS,
  })
  return response
}
