/**
 * Replaces exact phrases in the legal pages and the FAQ, leaving everything else as it is.
 * The phrases come from the REPLACE environment variable as JSON pairs, e.g.
 *   REPLACE='[["by DHL with","by DPD or DHL with"]]' pnpm payload run src/scripts/replace-text.ts
 * Prints what changed; phrases that are not found are reported, so typos are visible.
 */
import config from '@payload-config'
import { getPayload } from 'payload'

type Node = { text?: string; children?: Node[]; [key: string]: unknown }

const pairs = JSON.parse(process.env.REPLACE ?? '[]') as [string, string][]
if (!pairs.length) throw new Error('Set REPLACE to a JSON list of [from, to] pairs')

const found = new Set<string>()
const replace = (value: string) =>
  pairs.reduce((t, [from, to]) => {
    if (!t.includes(from)) return t
    found.add(from)
    return t.split(from).join(to)
  }, value)

function walk(node: Node): number {
  let changed = 0
  if (typeof node.text === 'string') {
    const next = replace(node.text)
    if (next !== node.text) {
      node.text = next
      changed++
    }
  }
  for (const child of node.children ?? []) changed += walk(child)
  return changed
}

const payload = await getPayload({ config })

const { docs: pages } = await payload.find({ collection: 'pages', limit: 100, depth: 0 })
for (const page of pages) {
  const content = page.content as { root: Node } | undefined
  if (!content) continue
  const changed = walk(content.root)
  if (!changed) continue
  await payload.update({ collection: 'pages', id: page.id, data: { content: content as never } })
  payload.logger.info(`${page.title}: ${changed} change(s)`)
}

const faq = await payload.findGlobal({ slug: 'faq' })
let faqChanged = 0
const items = (faq.items ?? []).map((item) => {
  const answer = replace(item.answer)
  if (answer !== item.answer) faqChanged++
  return { ...item, answer }
})
if (faqChanged) {
  await payload.updateGlobal({ slug: 'faq', data: { items } })
  payload.logger.info(`FAQ: ${faqChanged} answer(s) updated`)
}

for (const [from] of pairs) if (!found.has(from)) payload.logger.warn(`Not found: "${from}"`)
process.exit(0)
