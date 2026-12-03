import Link from 'next/link'

import { googleSignInEnabled } from '@/lib/googleAuth'

/**
 * "Continue with Google", then a divider before the email form. Hidden until Google is set up.
 * On Log in (no `signUp`) it only logs in existing customers; on Join it creates the account.
 */
export function GoogleButton({ next, signUp }: { next?: string; signUp?: boolean }) {
  if (!googleSignInEnabled()) return null
  const params = new URLSearchParams({ mode: signUp ? 'signup' : 'login' })
  if (next) params.set('next', next)
  const href = `/api/auth/google?${params}`

  return (
    <div className="google-signin">
      {/* a plain link: the browser leaves the site for Google, so no client-side navigation */}
      <a className="btn btn-google btn-wide" href={href}>
        <svg aria-hidden height="18" viewBox="0 0 48 48" width="18">
          <path
            d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.5z"
            fill="#FFC107"
          />
          <path
            d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
            fill="#FF3D00"
          />
          <path
            d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
            fill="#4CAF50"
          />
          <path
            d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.5z"
            fill="#1976D2"
          />
        </svg>
        {signUp ? 'Sign up with Google' : 'Log in with Google'}
      </a>
      {signUp && (
        <p className="muted small legal-note">
          By signing up with Google you confirm you are 18 or older and agree to our{' '}
          <Link href="/legal/terms">Terms &amp; Conditions</Link>. We only receive your name and
          email address (<Link href="/legal/privacy">Privacy Policy</Link>).
        </p>
      )}
      <p className="google-divider">
        <span>or with your email</span>
      </p>
    </div>
  )
}
