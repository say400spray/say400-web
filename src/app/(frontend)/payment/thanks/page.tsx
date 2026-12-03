import Link from 'next/link'
import { cookies } from 'next/headers'
import { timingSafeEqual } from 'crypto'

import { getPayloadClient } from '@/lib/payload'
import { LAST_LINK_ORDER_COOKIE } from '@/lib/payments/stripeLink'
import { privatePage } from '@/lib/seo'
import { TrackEvent } from '../../components/Analytics'
import { OrderSummary } from '../../components/OrderSummary'

export const metadata = privatePage('Thank you')

export const dynamic = 'force-dynamic'

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB)
}

/**
 * Where Stripe sends customers after they pay through a payment link (set as each link's
 * redirect in Stripe). The order comes from the cookie set when they left for Stripe; the site
 * cannot see the payment itself, so the order stays "awaiting payment" until staff mark it paid.
 */
export default async function PaymentThanksPage() {
  const [orderNumber, token] = ((await cookies()).get(LAST_LINK_ORDER_COOKIE)?.value ?? '').split(
    '.',
  )
  const payload = await getPayloadClient()
  const { docs } = orderNumber
    ? await payload.find({
        collection: 'orders',
        where: { orderNumber: { equals: orderNumber } },
        limit: 1,
      })
    : { docs: [] }
  const order = docs[0] && token && safeEqual(token, docs[0].accessToken ?? '') ? docs[0] : null

  return (
    <section className="container section narrow">
      {order && (
        <TrackEvent
          name="purchase"
          once={`order-${order.orderNumber}`}
          params={{
            transaction_id: order.orderNumber,
            currency: order.currency ?? 'GBP',
            value: order.total,
            shipping: order.shippingFee,
            items: order.items.map((item) => ({
              item_id:
                item.product && typeof item.product === 'object' ? item.product.slug : item.name,
              item_name: item.name,
              item_variant: item.variant ?? undefined,
              price: item.unitPrice,
              quantity: item.quantity,
            })),
          }}
        />
      )}
      <div className="result result-success">
        <h1>Thank you for your order</h1>
        <p>
          Your payment has gone through.
          {order ? (
            <>
              {' '}
              As soon as we have confirmed it, we send a confirmation to{' '}
              <strong>{order.email}</strong> and pack your order in plain packaging.
            </>
          ) : (
            ' We will email you a confirmation shortly.'
          )}
        </p>
      </div>
      {order && <OrderSummary hideStatus order={order} />}
      <p>
        <Link href="/account">Go to my account</Link>
      </p>
    </section>
  )
}
