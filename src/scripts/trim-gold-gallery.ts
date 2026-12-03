/**
 * Gold keeps three photos in its gallery: the 4th one (the two boxes) comes out of "More photos".
 * The media file itself stays in the library. Run with: pnpm payload run src/scripts/trim-gold-gallery.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const { docs } = await payload.find({
  collection: 'products',
  where: { slug: { equals: 'men-spray' } },
  limit: 1,
  depth: 1,
})
const product = docs[0]
if (!product) throw new Error('Product men-spray not found')

const variants = (product.variants ?? []).map((variant) => {
  if (variant.name !== 'Gold') return variant
  const gallery = (variant.gallery ?? []).filter(
    (m) => !(typeof m === 'object' && m && /boxes/.test(m.filename ?? '')),
  )
  payload.logger.info(`Gold: ${variant.gallery?.length} → ${gallery.length} photos`)
  return { ...variant, gallery: gallery.map((m) => (typeof m === 'object' && m ? m.id : m)) }
})

await payload.update({ collection: 'products', id: product.id, data: { variants } as never })
process.exit(0)
