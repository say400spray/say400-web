'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

import { applyConsent, track, trackPageView } from '@/lib/analytics'
import { CONSENT_EVENT, type Consent } from '@/lib/consent'

/**
 * Loads Google Analytics and the Meta Pixel once the visitor allows them, stops them if they
 * change their mind, and tells the Pixel about every page shown.
 */
export function Analytics() {
  const pathname = usePathname()

  useEffect(() => {
    trackPageView()
  }, [pathname])

  useEffect(() => {
    applyConsent()
    const onChange = (e: Event) => {
      applyConsent()
      // the page the visitor is on when they accept marketing counts as seen
      if ((e as CustomEvent<Consent>).detail?.marketing) trackPageView()
    }
    window.addEventListener(CONSENT_EVENT, onChange)
    return () => window.removeEventListener(CONSENT_EVENT, onChange)
  }, [])
  return null
}

/**
 * Sends one event (Google Analytics + its Meta counterpart) when the page shows. With `once`,
 * the event is sent a single time per browser tab (a purchase must not count twice when the
 * thank-you page is reloaded), and `once` also becomes Meta's event ID.
 */
export function TrackEvent({
  name,
  params,
  once,
}: {
  name: string
  params?: Record<string, unknown>
  once?: string
}) {
  // params arrive as a new object on every render; the serialised form keeps the effect stable
  const key = JSON.stringify({ name, params, once })
  useEffect(() => {
    const event = JSON.parse(key) as {
      name: string
      params?: Record<string, unknown>
      once?: string
    }
    const seen = event.once && `ga_sent_${event.once}`
    try {
      if (seen && sessionStorage.getItem(seen)) return
    } catch {}
    if (!track(event.name, event.params, event.once)) return
    try {
      if (seen) sessionStorage.setItem(seen, '1')
    } catch {}
  }, [key])
  return null
}
