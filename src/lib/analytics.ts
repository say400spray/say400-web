/**
 * Google Analytics 4 and the Meta Pixel, each loaded only after the visitor accepts that kind of
 * cookie in the banner (UK PECR / EU ePrivacy): analytics → Google Analytics, marketing → Meta
 * Pixel. Before that, and after a "no", nothing is sent to either.
 */
import { readConsent } from './consent'

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || 'G-KZD7H3VMTJ'
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || '1160584056831472'

type Tag = (...args: unknown[]) => void
type Fbq = Tag & { queue?: unknown[]; callMethod?: Tag; loaded?: boolean; version?: string }

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: Tag
    fbq?: Fbq
    _fbq?: Fbq
  }
}

function loadScript(src: string) {
  const script = document.createElement('script')
  script.async = true
  script.src = src
  document.head.appendChild(script)
}

function deleteCookies(match: (name: string) => boolean) {
  const host = location.hostname.replace(/^www\./, '')
  for (const cookie of document.cookie.split('; ')) {
    const name = cookie.split('=')[0]
    if (!match(name)) continue
    for (const domain of ['', `; Domain=${host}`, `; Domain=.${host}`]) {
      document.cookie = `${name}=; Max-Age=0; Path=/${domain}`
    }
  }
}

/** Starts gtag (once) when analytics is allowed; returns it, or null without consent. */
export function ensureGtag(): Tag | null {
  if (typeof window === 'undefined' || !GA_ID || !readConsent()?.analytics) return null
  ;(window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = false
  if (window.gtag) return window.gtag

  window.dataLayer = window.dataLayer || []
  // gtag needs the real `arguments` object, not an array
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments)
  }
  // Google ads stay off: the marketing choice only covers the Meta Pixel for now
  window.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  })
  window.gtag('js', new Date())
  window.gtag('config', GA_ID, { anonymize_ip: true })
  loadScript(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`)
  return window.gtag
}

/** Starts the Meta Pixel (once) when marketing is allowed; returns fbq, or null without consent. */
export function ensureFbq(): Fbq | null {
  if (typeof window === 'undefined' || !META_PIXEL_ID || !readConsent()?.marketing) return null
  if (window.fbq) {
    window.fbq('consent', 'grant')
    return window.fbq
  }

  // Meta's standard loader: queues calls until fbevents.js arrives
  const fbq: Fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args)
    else fbq.queue!.push(args)
  }
  fbq.queue = []
  fbq.loaded = true
  fbq.version = '2.0'
  window.fbq = fbq
  window._fbq = fbq
  fbq('init', META_PIXEL_ID)
  loadScript('https://connect.facebook.net/en_US/fbevents.js')
  return fbq
}

/** Turns tracking off for whatever the visitor no longer allows, and removes those cookies. */
export function applyConsent() {
  if (typeof window === 'undefined') return
  const consent = readConsent()
  if (consent?.analytics) ensureGtag()
  else {
    ;(window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = true
    window.gtag?.('consent', 'update', { analytics_storage: 'denied' })
    deleteCookies((name) => name === '_ga' || name.startsWith('_ga_'))
  }
  if (consent?.marketing) ensureFbq()
  else {
    window.fbq?.('consent', 'revoke')
    deleteCookies((name) => name === '_fbp' || name === '_fbc')
  }
}

/** A page was shown (Next.js changes pages without a full reload). Google counts these itself. */
export function trackPageView() {
  ensureFbq()?.('track', 'PageView')
}

export interface AnalyticsItem {
  item_id: string
  item_name: string
  item_variant?: string
  price?: number
  quantity?: number
}

// GA4 event name → Meta standard event
const META_EVENTS: Record<string, string> = {
  view_item: 'ViewContent',
  add_to_cart: 'AddToCart',
  begin_checkout: 'InitiateCheckout',
  purchase: 'Purchase',
  sign_up: 'CompleteRegistration',
  generate_lead: 'Lead',
}

function metaParams(params: Record<string, unknown>) {
  const items = (params.items as AnalyticsItem[] | undefined) ?? []
  return {
    content_type: 'product',
    content_ids: [...new Set(items.map((i) => i.item_id))],
    contents: items.map((i) => ({ id: i.item_id, quantity: i.quantity ?? 1 })),
    num_items: items.reduce((n, i) => n + (i.quantity ?? 1), 0) || undefined,
    ...(params.value != null ? { value: params.value, currency: params.currency } : {}),
  }
}

/**
 * Sends one event to Google Analytics and, as its Meta counterpart, to the Meta Pixel, each only
 * with consent. `eventId` lets Meta match it with the same event sent from the server later.
 * Returns whether anything was sent.
 */
export function track(
  event: string,
  params: Record<string, unknown> = {},
  eventId?: string,
): boolean {
  const gtag = ensureGtag()
  gtag?.('event', event, params)
  const metaEvent = META_EVENTS[event]
  const fbq = metaEvent ? ensureFbq() : null
  fbq?.('track', metaEvent, metaParams(params), eventId ? { eventID: eventId } : undefined)
  return Boolean(gtag || fbq)
}
