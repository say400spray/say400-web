/**
 * Adds Google Analytics to the legal pages: the Cookie Policy gets the new text from
 * legal-content.ts, and the Privacy Policy gets Google in its "Who we share data with" list.
 * Pages already changed by hand in the admin are left alone (the script says so).
 * Run with: pnpm payload run src/scripts/update-cookie-policy.ts
 */
import config from '@payload-config'
import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { getPayload } from 'payload'

import { legalPages } from './legal-content'

type Node = { type?: string; text?: string; children?: Node[]; [key: string]: unknown }

const text = (node: Node): string =>
  node.text ?? (node.children ?? []).map(text).join(node.type === 'root' ? '\n' : '')

const payload = await getPayload({ config })
const editorConfig = await editorConfigFactory.default({ config: payload.config })
const lexical = (markdown: string) =>
  convertMarkdownToLexical({ editorConfig, markdown: markdown.trim() }) as unknown as {
    root: Node
  }
const page = async (slug: string) =>
  (await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1 }))
    .docs[0]

// Cookie Policy: still the seeded text with the placeholder, so it is replaced as a whole
const cookies = await page('cookies')
const cookieSource = legalPages.find((p) => p.slug === 'cookies')!
if (!cookies) payload.logger.warn('No Cookie Policy page')
else if (!text((cookies.content as { root: Node }).root).includes('[No analytics cookies')) {
  payload.logger.warn('Cookie Policy was edited in the admin, update it there by hand')
} else {
  await payload.update({
    collection: 'pages',
    id: cookies.id,
    data: { content: lexical(cookieSource.markdown) as never },
  })
  payload.logger.info('Cookie Policy updated')
}

// Privacy Policy: only the Google line is added after Mollie, the rest stays as it is
const privacy = await page('privacy')
const content = privacy?.content as { root: Node } | undefined
const googleLine = legalPages
  .find((p) => p.slug === 'privacy')!
  .markdown.split('\n')
  .find((l) => l.includes('Google Ireland'))!
if (!privacy || !content) payload.logger.warn('No Privacy Policy page')
else if (text(content.root).includes('Google Ireland')) {
  payload.logger.info('Privacy Policy already mentions Google')
} else {
  const list = content.root.children?.find(
    (n) => n.type === 'list' && text(n).includes('Mollie B.V.'),
  )
  const items = list?.children
  const at = items?.findIndex((li) => text(li).includes('Mollie B.V.')) ?? -1
  const newItem = (lexical(googleLine).root.children?.[0]?.children ?? [])[0]
  if (!items || at < 0 || !newItem) {
    payload.logger.warn('Privacy Policy sharing list not found, add Google there by hand')
  } else {
    items.splice(at + 1, 0, newItem)
    items.forEach((li, i) => (li.value = i + 1))
    await payload.update({ collection: 'pages', id: privacy.id, data: { content: content as never } })
    payload.logger.info('Privacy Policy updated')
  }
}

process.exit(0)
