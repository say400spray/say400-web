/**
 * Puts the client's Stripe payment links on the Men Spray colours (Product → colour →
 * "Stripe payment link"). Each link was checked against the colour's GBP price on 3 Dec 2026.
 * Run with: pnpm payload run src/scripts/set-payment-links.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const LINKS: Record<string, { link: string; price: number }> = {
  Gold: { link: 'https://buy.stripe.com/cNi3cnaEw6tvduggg3bMQ00', price: 19.99 },
  Copper: { link: 'https://buy.stripe.com/5kQaEPaEw9FH1Lyd3RbMQ01', price: 34.99 },
  Red: { link: 'https://buy.stripe.com/aFa4gr5kcaJLeyk6FtbMQ02', price: 39.99 },
  Burgundy: { link: 'https://buy.stripe.com/7sY00bbIA9FHdug0h5bMQ03', price: 59.99 },
  Rose: { link: 'https://buy.stripe.com/9B600baEwcRTai46FtbMQ04', price: 64.99 },
}

const payload = await getPayload({ config })
const { docs } = await payload.find({
  collection: 'products',
  where: { slug: { equals: 'men-spray' } },
  limit: 1,
  depth: 0,
})
const product = docs[0]
if (!product) throw new Error('Product men-spray not found')

const variants = (product.variants ?? []).map((variant) => {
  const entry = LINKS[variant.name]
  if (!entry) return variant
  // a link has a fixed price: refuse to connect it to a colour sold at another price
  if (Math.abs((variant.price ?? 0) - entry.price) > 0.001) {
    throw new Error(`${variant.name} costs £${variant.price}, its Stripe link £${entry.price}`)
  }
  return { ...variant, paymentLink: entry.link }
})

await payload.update({ collection: 'products', id: product.id, data: { variants } })
for (const v of variants) payload.logger.info(`${v.name}: ${v.paymentLink ?? 'no link'}`)
process.exit(0)
