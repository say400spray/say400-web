/**
 * Brings the tracking parts of the legal pages in line with legal-content.ts, without touching
 * anything else on them (other text may have been edited in the admin):
 * - Cookie Policy: the "Analytics cookies" and "Marketing cookies" sections
 * - Privacy Policy: the Google and Meta lines in "Who we share data with"
 * Run with: pnpm payload run src/scripts/update-cookie-policy.ts
 */
import config from '@payload-config'
import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { getPayload } from 'payload'

import { legalPages } from './legal-content'

type Node = { type?: string; tag?: string; text?: string; children?: Node[]; [key: string]: unknown }

const text = (node: Node): string =>
  node.text ?? (node.children ?? []).map(text).join(node.type === 'root' ? '\n' : '')

const payload = await getPayload({ config })
const editorConfig = await editorConfigFactory.default({ config: payload.config })
const blocks = (markdown: string) =>
  (convertMarkdownToLexical({ editorConfig, markdown: markdown.trim() }) as unknown as { root: Node })
    .root.children ?? []
const source = (slug: string) => legalPages.find((p) => p.slug === slug)!.markdown
const page = async (slug: string) =>
  (await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1 }))
    .docs[0]

/** The blocks of one "## heading" section: from the heading up to the next heading. */
function section(nodes: Node[], heading: string): [number, number] {
  const start = nodes.findIndex((n) => n.type === 'heading' && text(n).trim() === heading)
  if (start < 0) return [-1, -1]
  const next = nodes.findIndex((n, i) => i > start && n.type === 'heading')
  return [start, next < 0 ? nodes.length : next]
}

// Cookie Policy: replace the two tracking sections with the current text
const cookies = await page('cookies')
if (cookies) {
  const root = (cookies.content as { root: Node }).root
  const nodes = root.children ?? []
  const fresh = blocks(source('cookies'))
  let changed = false
  for (const heading of ['Analytics cookies', 'Marketing cookies']) {
    const [from, to] = section(nodes, heading)
    const [newFrom, newTo] = section(fresh, heading)
    if (from < 0 || newFrom < 0) {
      payload.logger.warn(`Cookie Policy: no "${heading}" section, update it by hand`)
      continue
    }
    const replacement = fresh.slice(newFrom, newTo)
    if (JSON.stringify(nodes.slice(from, to).map(text)) === JSON.stringify(replacement.map(text)))
      continue
    nodes.splice(from, to - from, ...replacement)
    changed = true
  }
  if (changed) {
    await payload.update({ collection: 'pages', id: cookies.id, data: { content: { root } as never } })
    payload.logger.info('Cookie Policy updated')
  } else payload.logger.info('Cookie Policy already up to date')
}

// Privacy Policy: add the missing provider lines after Mollie in the sharing list
const privacy = await page('privacy')
if (privacy) {
  const root = (privacy.content as { root: Node }).root
  const list = root.children?.find((n) => n.type === 'list' && text(n).includes('Mollie B.V.'))
  const items = list?.children
  const lines = source('privacy')
    .split('\n')
    .filter((l) => l.includes('Google Ireland') || l.includes('Meta Platforms Ireland'))
  let at = items?.findIndex((li) => text(li).includes('Mollie B.V.')) ?? -1
  if (!items || at < 0) {
    payload.logger.warn('Privacy Policy sharing list not found, add the providers by hand')
  } else {
    let added = 0
    for (const line of lines) {
      const name = line.match(/\*\*(.+?)\*\*/)![1]
      const existing = items.findIndex((li) => text(li).includes(name))
      if (existing >= 0) {
        at = existing
        continue
      }
      const item = blocks(line)[0]?.children?.[0]
      if (!item) continue
      items.splice(++at, 0, item)
      added++
    }
    if (added) {
      items.forEach((li, i) => (li.value = i + 1))
      await payload.update({ collection: 'pages', id: privacy.id, data: { content: { root } as never } })
      payload.logger.info(`Privacy Policy: ${added} provider(s) added`)
    } else payload.logger.info('Privacy Policy already up to date')
  }
}

process.exit(0)
