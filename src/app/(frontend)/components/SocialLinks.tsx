import type { CompanyInfo } from '@/payload-types'

type Social = NonNullable<CompanyInfo['social']>

const icons = {
  facebook: (
    <path d="M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v1.9H8v3.2h2.6V21h3.4v-9.3h2.6l.4-3.2z" />
  ),
  instagram: (
    <>
      <rect fill="none" height="16" rx="4.5" stroke="currentColor" strokeWidth="1.8" width="16" x="4" y="4" />
      <circle cx="12" cy="12" fill="none" r="3.7" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="16.6" cy="7.4" r="1.1" />
    </>
  ),
  whatsapp: (
    <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3zm0 16.4c-1.4 0-2.8-.4-4-1.1l-.3-.2-2.7.7.7-2.6-.2-.3A7.4 7.4 0 1 1 12 19.4zm4.1-5.5c-.2-.1-1.3-.7-1.5-.7-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1-.2-.1-1-.4-1.8-1.1-.7-.6-1.1-1.3-1.3-1.5-.1-.2 0-.4.1-.5l.4-.4.2-.4v-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.4c.1.1 1.6 2.4 3.9 3.4 1.4.6 1.9.6 2.6.5.4-.1 1.3-.5 1.5-1 .2-.5.2-.9.1-1l-.4-.2z" />
  ),
  telegram: (
    <path d="M20.7 4.3 2.9 11.2c-1.2.5-1.2 1.2-.2 1.5l4.6 1.4 1.8 5.4c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.2-2.2 4.6 3.4c.8.5 1.5.2 1.7-.8l3-14.3c.3-1.3-.5-1.8-1.3-1.5zM8.5 13.9l9.2-5.8c.5-.3.9-.1.5.2l-7.9 7.1-.3 3.3z" />
  ),
}

/** WhatsApp chat link from a phone number written any way ("+44 7345 693319") */
const whatsappLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, '')}`

/** Round icon links to the shop's social accounts; hidden when none is set. */
export function SocialLinks({ social }: { social?: Social | null }) {
  const links = [
    { key: 'facebook', label: 'Say400 on Facebook', href: social?.facebook },
    { key: 'instagram', label: 'Say400 on Instagram', href: social?.instagram },
    {
      key: 'whatsapp',
      label: 'Chat with Say400 on WhatsApp',
      href: social?.whatsapp ? whatsappLink(social.whatsapp) : null,
    },
    { key: 'telegram', label: 'Say400 on Telegram', href: social?.telegram },
  ].filter((l): l is { key: keyof typeof icons; label: string; href: string } => Boolean(l.href))
  if (!links.length) return null

  return (
    <nav aria-label="Say400 on social media" className="footer-social">
      {links.map((l) => (
        <a
          aria-label={l.label}
          className="social-link"
          href={l.href}
          key={l.key}
          rel="noopener noreferrer"
          target="_blank"
          title={l.label}
        >
          <svg aria-hidden fill="currentColor" viewBox="0 0 24 24">
            {icons[l.key]}
          </svg>
        </a>
      ))}
    </nav>
  )
}
