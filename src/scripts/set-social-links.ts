/**
 * Fills in the Say400 social accounts: the footer icons (Company details → Social media) and the
 * "follow us" links on the free sample page (Shop settings → Free samples). Other settings stay.
 * Run with: pnpm payload run src/scripts/set-social-links.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const social = {
  facebook: 'https://www.facebook.com/profile.php?id=61596918457617',
  instagram: 'https://www.instagram.com/say400official/',
  whatsapp: '+44 7345 693319',
  telegram: 'https://t.me/SAYYAS400',
}

const payload = await getPayload({ config })

await payload.updateGlobal({ slug: 'company-info', data: { social } })
payload.logger.info('Footer social links set')

const settings = await payload.findGlobal({ slug: 'shop-settings' })
await payload.updateGlobal({
  slug: 'shop-settings',
  data: {
    freeSamples: {
      ...settings.freeSamples,
      instagram: social.instagram,
      facebook: social.facebook,
      telegram: social.telegram,
    },
  },
})
payload.logger.info('Free sample page social links set')

process.exit(0)
