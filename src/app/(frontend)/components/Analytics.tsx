'use client'

import { useEffect } from 'react'

import { disableAnalytics, ensureGtag, track } from '@/lib/analytics'
import { CONSENT_EVENT, type Consent } from '@/lib/consent'

/** Loads Google Analytics once the visitor allows it, and stops it if they change their mind. */
export function Analytics() {
  useEffect(() => {
    ensureGtag()
    const onChange = (e: Event) => {
      if ((e as CustomEvent<Consent>).detail?.analytics) ensureGtag()
      else disableAnalytics()
    }
    window.addEventListener(CONSENT_EVENT, onChange)
    return () => window.removeEventListener(CONSENT_EVENT, onChange)
  }, [])
  return null
}

/**
 * Sends one GA4 event when the page shows. With `once`, the event is sent a single time per
 * browser tab (a purchase must not count twice when the thank-you page is reloaded).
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
    if (!track(event.name, event.params)) return
    try {
      if (seen) sessionStorage.setItem(seen, '1')
    } catch {}
  }, [key])
  return null
}
