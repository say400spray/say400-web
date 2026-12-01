/**
 * Takes out, for now, the [placeholders] that still wait for the client's answer, so visitors
 * never see them: the IOSS choice (Shipping Policy + FAQ), "prices include VAT" (Terms), the
 * accountant and the EU GDPR representative (Privacy Policy). Put the real text back in the admin
 * once the client answers. Everything else on the pages stays as it is.
 * Run with: pnpm payload run src/scripts/hide-open-placeholders.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

type Node = { type?: string; tag?: string; text?: string; children?: Node[]; [key: string]: unknown }

const text = (node: Node): string => node.text ?? (node.children ?? []).map(text).join('')

const NO_IOSS =
  'Import VAT and customs charges may apply on delivery, depending on your country.'
const IOSS_FAQ =
  'Because we ship from the UK, EU orders pass through customs, and import VAT or customs charges may apply on delivery, depending on your country. Full details are in our Shipping Policy.'

/** Edits one list of sibling blocks in place; returns how many changes were made. */
function clean(nodes: Node[]): number {
  let changes = 0
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i]
    const t = text(node)
    if (t.startsWith('[OPTION A')) {
      nodes.splice(i, 1)
      changes++
    } else if (t.startsWith('[OPTION B') && node.children) {
      node.children = [{ ...node.children[0], text: NO_IOSS }]
      changes++
    } else if (node.type === 'listitem' && t.includes('[Accountant]')) {
      nodes.splice(i, 1)
      changes++
    } else if (node.type === 'heading' && t.trim() === 'EU representative') {
      // the heading and its placeholder paragraph go together
      const next = nodes[i + 1]
      nodes.splice(i, next && text(next).includes('Article 27') ? 2 : 1)
      changes++
    } else if (t.includes('[Prices include VAT at the applicable rate.]')) {
      for (const child of node.children ?? []) {
        if (child.text?.includes('[Prices include VAT')) {
          child.text = child.text.replace(' [Prices include VAT at the applicable rate.]', '')
          changes++
        }
      }
    } else if (node.children) {
      changes += clean(node.children)
      if (node.type === 'list') node.children.forEach((li, n) => (li.value = n + 1))
    }
  }
  return changes
}

const payload = await getPayload({ config })

const { docs: pages } = await payload.find({ collection: 'pages', limit: 100, depth: 0 })
for (const page of pages) {
  const content = page.content as { root: Node } | undefined
  if (!content?.root.children) continue
  const changes = clean(content.root.children)
  if (!changes) continue
  await payload.update({ collection: 'pages', id: page.id, data: { content: content as never } })
  payload.logger.info(`${page.title}: ${changes} change(s)`)
}

const faq = await payload.findGlobal({ slug: 'faq' })
const items = (faq.items ?? []).map((item) =>
  item.answer.includes('[Update this answer once the IOSS decision is made.]')
    ? { ...item, answer: IOSS_FAQ }
    : item,
)
if (JSON.stringify(items) !== JSON.stringify(faq.items)) {
  await payload.updateGlobal({ slug: 'faq', data: { items } })
  payload.logger.info('FAQ: customs answer updated')
}

process.exit(0)
