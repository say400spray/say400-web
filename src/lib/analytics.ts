/**
 * Google Analytics 4, loaded only after the visitor accepts analytics cookies in the banner
 * (UK PECR / EU ePrivacy). Before that, and after a "no", nothing is sent to Google.
 */
import { readConsent } from './consent'

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || 'G-KZD7H3VMTJ'

type Gtag = (...args: unknown[]) => void

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: Gtag
  }
}

/** Starts gtag (once) when analytics is allowed; returns it, or null without consent. */
export function ensureGtag(): Gtag | null {
  if (typeof window === 'undefined' || !GA_ID || !readConsent()?.analytics) return null
  const w = window as unknown as Record<string, unknown>
  w[`ga-disable-${GA_ID}`] = false
  if (window.gtag) return window.gtag

  window.dataLayer = window.dataLayer || []
  // gtag needs the real `arguments` object, not an array
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments)
  }
  // advertising stays off: the banner's "marketing" choice is not used for ads yet
  window.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  })
  window.gtag('js', new Date())
  window.gtag('config', GA_ID, { anonymize_ip: true })

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  document.head.appendChild(script)
  return window.gtag
}

/** Turns tracking off after the visitor withdraws consent, and removes the GA cookies. */
export function disableAnalytics() {
  if (typeof window === 'undefined' || !GA_ID) return
  ;(window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = true
  window.gtag?.('consent', 'update', { analytics_storage: 'denied' })
  const host = location.hostname.replace(/^www\./, '')
  for (const cookie of document.cookie.split('; ')) {
    const name = cookie.split('=')[0]
    if (name === '_ga' || name.startsWith('_ga_')) {
      for (const domain of ['', `; Domain=${host}`, `; Domain=.${host}`]) {
        document.cookie = `${name}=; Max-Age=0; Path=/${domain}`
      }
    }
  }
}

export interface AnalyticsItem {
  item_id: string
  item_name: string
  item_variant?: string
  price?: number
  quantity?: number
}

/** Sends a GA4 event when analytics is allowed; returns whether it was sent. */
export function track(event: string, params: Record<string, unknown> = {}): boolean {
  const gtag = ensureGtag()
  gtag?.('event', event, params)
  return Boolean(gtag)
}
