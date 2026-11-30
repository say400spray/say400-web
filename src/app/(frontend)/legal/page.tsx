import type { Metadata } from 'next'
import Link from 'next/link'

import { cached } from '@/lib/cms'
import { getPayloadClient } from '@/lib/payload'
import { pageMeta } from '@/lib/seo'
import { BackLink } from '../components/BackLink'
import { CompanyDetails } from '../components/CompanyDetails'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMeta(
  'Help & legal',
  'Delivery, returns, terms, privacy and cookie policies for the Say400 online shop.',
  '/legal',
)

/**
 * /legal itself: every help and legal page in one list. Search engines try the parent of
 * /legal/terms etc., and this answers it instead of a 404.
 */
export default async function LegalIndex() {
  const payload = await getPayloadClient()
  const { docs: pages } = await cached(['legal-index'], () =>
    payload.find({
      collection: 'pages',
      sort: 'footerOrder',
      limit: 100,
      depth: 0,
      select: { title: true, slug: true },
    }),
  )

  return (
    <section className="container section legal">
      <BackLink />
      <p className="eyebrow">Help</p>
      <h1>Help & legal</h1>
      <div className="prose">
        <ul>
          {pages.map((page) => (
            <li key={page.id}>
              <Link href={`/legal/${page.slug}`}>{page.title}</Link>
            </li>
          ))}
        </ul>
      </div>
      <CompanyDetails />
    </section>
  )
}
