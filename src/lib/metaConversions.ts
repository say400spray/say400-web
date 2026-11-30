/**
 * Meta Conversions API: reports a paid order to Meta from the server, so the sale still counts
 * when the browser blocked the Pixel or the customer closed the tab before the thank-you page.
 *
 * Same consent rule as the Pixel: only for customers who accepted marketing cookies when they
 * placed the order. Meta receives the same event ID as the browser Pixel ("order-<number>") and
 * counts the sale once. Email and customer ID are sent hashed (SHA-256), as Meta requires.
 *
 * Needs META_CAPI_TOKEN (Events Manager → Say400 Pixel → Settings → Conversions API → Generate
 * access token) in the hosting environment; without it nothing is sent.
 * META_CAPI_TEST_CODE (optional) shows the events under "Test events" in Events Manager.
 */
import { createHash } from 'crypto'

import type { Order } from '@/payload-types'
import { META_PIXEL_ID } from './analytics'
import { CONSENT_COOKIE, type Consent } from './consent'

const GRAPH_VERSION = process.env.META_GRAPH_VERSION || 'v24.0'

export type AdTracking = {
  fbp?: string
  fbc?: string
  ip?: string
  userAgent?: string
  sourceUrl?: string
  contentIds?: string[]
}

const sha256 = (value: string) =>
  createHash('sha256').update(value.trim().toLowerCase()).digest('hex')

/**
 * What Meta needs to match the sale to an ad click, read from the checkout request.
 * Returns null when the customer has not accepted marketing cookies.
 */
export async function captureAdTracking(contentIds: string[]): Promise<AdTracking | null> {
  const { cookies, headers } = await import('next/headers')
  const jar = await cookies()
  let consent: Consent | null = null
  try {
    consent = JSON.parse(decodeURIComponent(jar.get(CONSENT_COOKIE)?.value ?? 'null'))
  } catch {}
  if (!consent?.marketing) return null

  const h = await headers()
  return {
    fbp: jar.get('_fbp')?.value,
    fbc: jar.get('_fbc')?.value,
    ip: h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || undefined,
    userAgent: h.get('user-agent') ?? undefined,
    sourceUrl: h.get('referer') ?? undefined,
    contentIds,
  }
}

/** Sends the Purchase event for a paid order; does nothing without consent or token. */
export async function sendMetaPurchase(order: Order) {
  const token = process.env.META_CAPI_TOKEN
  const tracking = order.adTracking as AdTracking | null | undefined
  if (!token || !META_PIXEL_ID || !tracking) return

  const customerId = typeof order.customer === 'object' ? order.customer.id : order.customer
  const country = order.shippingAddress?.country
  const event = {
    event_name: 'Purchase',
    event_time: Math.floor(Date.now() / 1000),
    event_id: `order-${order.orderNumber}`,
    action_source: 'website',
    event_source_url: tracking.sourceUrl,
    user_data: {
      em: [sha256(order.email)],
      external_id: [sha256(String(customerId))],
      ...(country ? { country: [sha256(country)] } : {}),
      client_ip_address: tracking.ip,
      client_user_agent: tracking.userAgent,
      fbp: tracking.fbp,
      fbc: tracking.fbc,
    },
    custom_data: {
      currency: order.currency ?? 'GBP',
      value: order.total,
      order_id: order.orderNumber,
      content_type: 'product',
      content_ids: tracking.contentIds,
      num_items: order.items.reduce((n, i) => n + i.quantity, 0),
    },
  }

  const res = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${META_PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: [event],
        ...(process.env.META_CAPI_TEST_CODE
          ? { test_event_code: process.env.META_CAPI_TEST_CODE }
          : {}),
      }),
      signal: AbortSignal.timeout(8000),
    },
  )
  if (!res.ok) throw new Error(`Meta Conversions API ${res.status}: ${await res.text()}`)
}
