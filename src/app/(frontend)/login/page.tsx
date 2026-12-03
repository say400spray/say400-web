import Link from 'next/link'
import { redirect } from 'next/navigation'

import { getCurrentCustomer } from '@/lib/payload'
import { safePath } from '@/lib/site'
import { loginAction } from '../actions'
import { ActionForm } from '../components/Forms'
import { GoogleButton } from '../components/GoogleButton'
import { PasswordInput } from '../components/PasswordInput'
import { privatePage } from '@/lib/seo'

export const metadata = privatePage('Log in')

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; google?: string }>
}) {
  const { next = '', google } = await searchParams
  if (await getCurrentCustomer()) redirect(safePath(next, '/account'))

  return (
    <section className="container section narrow">
      <h1>Log in</h1>
      {google && (
        <p className="alert alert-error">
          {google === 'cancelled'
            ? 'Google sign-in was cancelled.'
            : google === 'unverified'
              ? 'Your Google email address is not verified. Please log in with your email instead.'
              : 'Google sign-in did not work. Please try again or log in with your email.'}
        </p>
      )}
      <GoogleButton next={next} signUp />
      <ActionForm action={loginAction} submitLabel="Log in">
        <input name="next" type="hidden" value={next} />
        <label>
          Email
          <input autoComplete="email" name="email" required type="email" />
        </label>
        <label>
          Password
          <PasswordInput autoComplete="current-password" name="password" required />
        </label>
      </ActionForm>
      <p className="muted">
        New here?{' '}
        <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ''}`}>
          Create an account
        </Link>
      </p>
    </section>
  )
}
