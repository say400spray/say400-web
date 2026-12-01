/**
 * Fills in what the client confirmed on 1 December 2026: the company (Raitis Line Limited),
 * the returns address, the couriers and the dispatch cut-off. Sets Company details and replaces
 * the matching [placeholders] in the legal pages and the FAQ; everything else stays as it is.
 * Run with: pnpm payload run src/scripts/fill-company-details.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const ADDRESS = '92 Wilton Road, Flat 12\nLondon SW1V 1DW\nUnited Kingdom'
const ONE_LINE_ADDRESS = ADDRESS.replace(/\n/g, ', ')
const DISPATCH =
  'dispatched the same working day for orders placed by 3 pm (UK time), otherwise the next working day'

export const REPLACEMENTS: [RegExp | string, string][] = [
  // Shipping Policy
  [
    /dispatched within \[1–2\] working days, delivered in \[1–3\] working days\./,
    `${DISPATCH}, delivered by Royal Mail with tracking, usually in 1–3 working days.`,
  ],
  [
    /dispatched within \[1–2\] working days, delivered in \[3–8\] working days\./,
    `${DISPATCH}, delivered by DPD or DHL with tracking, usually in 3–8 working days.`,
  ],
  // Returns & Cancellation
  ['[RETURNS ADDRESS]', `Raitis Line Limited (Say400 returns), ${ONE_LINE_ADDRESS}`],
  ['[unless they are faulty or not as described]', 'unless they are faulty or not as described'],
  ['[Company name, address and email]', `Raitis Line Limited, ${ONE_LINE_ADDRESS}, support@say400.com`],
  ['[30]', '30'],
  // Terms
  ['[3]', '3'],
  // Privacy Policy: providers that are known already
  ['[Email provider, e.g. Resend]', 'Resend, Inc.'],
  ['[Hosting provider]', 'Vercel Inc. and Neon Inc.'],
  ['[Courier(s), e.g. Royal Mail, DHL]', 'Royal Mail (UK), DPD and DHL (EU)'],
  // FAQ
  [
    'Delivery usually takes [1–3] working days in the UK and [3–8] working days to EU countries.',
    'Orders placed by 3 pm (UK time) on a working day leave the same day. Delivery usually takes 1–3 working days in the UK (Royal Mail) and 3–8 working days to EU countries (DPD or DHL).',
  ],
]

const replaceAll = (value: string) =>
  REPLACEMENTS.reduce(
    (text, [from, to]) => (typeof from === 'string' ? text.split(from).join(to) : text.replace(from, to)),
    value,
  )

type Node = { text?: string; children?: Node[]; [key: string]: unknown }

/** Replaces inside every text node; returns how many nodes changed. */
function walk(node: Node): number {
  let changed = 0
  if (typeof node.text === 'string') {
    const next = replaceAll(node.text)
    if (next !== node.text) {
      node.text = next
      changed++
    }
  }
  for (const child of node.children ?? []) changed += walk(child)
  return changed
}

const payload = await getPayload({ config })

await payload.updateGlobal({
  slug: 'company-info',
  data: {
    legalName: 'Raitis Line Limited',
    registeredAddress: ADDRESS,
    companyNumber: '17215585',
  },
})
payload.logger.info('Company details set')

const { docs: pages } = await payload.find({ collection: 'pages', limit: 100, depth: 0 })
for (const page of pages) {
  const content = page.content as { root: Node } | undefined
  if (!content) continue
  const changed = walk(content.root)
  if (!changed) continue
  await payload.update({ collection: 'pages', id: page.id, data: { content: content as never } })
  payload.logger.info(`${page.title}: ${changed} placeholder(s) filled`)
}

const faq = await payload.findGlobal({ slug: 'faq' })
let faqChanged = 0
const items = (faq.items ?? []).map((item) => {
  const answer = replaceAll(item.answer)
  if (answer !== item.answer) faqChanged++
  return { ...item, answer }
})
if (faqChanged) {
  await payload.updateGlobal({ slug: 'faq', data: { items } })
  payload.logger.info(`FAQ: ${faqChanged} answer(s) updated`)
}

process.exit(0)
