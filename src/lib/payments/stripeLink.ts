/**
 * Paying through a fixed Stripe Payment Link (one per colour, set on the variant in the admin).
 *
 * A link has a fixed price, so such an order is always one unit, in GBP, without first-order
 * offers. The order is created here as "awaiting payment" with the address the customer gave on
 * the site; the link gets the order number (client_reference_id) and email, so the payment in
 * Stripe shows which order it is. Without Stripe API keys the site cannot see the payment: staff
 * set the order to Paid in the admin when Stripe's email arrives, which sends the confirmation.
 */
import type { Order } from '../../payload-types'
import type { ProductVariant } from '../variants'

export const STRIPE_LINK = 'stripe_link'

/** Where Stripe sends the customer after paying (set as the link's redirect in Stripe). */
export const STRIPE_THANKS_PATH = '/payment/thanks'

/** Cookie naming the last order paid by link, so the thank-you page knows which one it was. */
export const LAST_LINK_ORDER_COOKIE = 'link_order'

export const paysByLink = (variant: Pick<ProductVariant, 'paymentLink'> | null | undefined) =>
  Boolean(variant?.paymentLink)

export const isLinkOrder = (order: Pick<Order, 'payment'>) =>
  order.payment?.provider === STRIPE_LINK

/** The variant's link, carrying the order number and the customer's email. */
export function paymentLinkFor(link: string, order: Pick<Order, 'orderNumber' | 'email'>) {
  const url = new URL(link)
  url.searchParams.set('client_reference_id', order.orderNumber!)
  url.searchParams.set('prefilled_email', order.email)
  return url.toString()
}
