import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { CONTACT } from '@/lib/contact'
import { ThemeToggle } from './ThemeToggle'

export function Footer() {
  const t = useTranslations()
  return (
    <footer className="bg-[#160b06] px-4 py-14 text-mist sm:px-[5vw]">
      <div className="mx-auto grid max-w-[1240px] gap-10 md:grid-cols-3">
        <div>
          <img src="/brand/logo-white.svg" alt={t('meta.siteName')} width={600} height={401} className="mb-5 w-48" />
          <p className="text-gold-d">{t('footer.roles')}</p>
        </div>
        <address className="space-y-2 text-[15px] not-italic">
          <p>{CONTACT.address}</p>
          <p>
            <a href={CONTACT.phoneHref} className="underline-offset-4 hover:underline">
              {CONTACT.phone}
            </a>
          </p>
          <p>
            <a href={`mailto:${CONTACT.email}`} className="underline-offset-4 hover:underline">
              {CONTACT.email}
            </a>
          </p>
          <p>{t('footer.social', { handle: CONTACT.socialHandle })}</p>
        </address>
        <div className="flex flex-col gap-2 text-[15px]">
          <Link href="/legal/privacy">{t('nav.privacy')}</Link>
          <Link href="/legal/terms">{t('nav.terms')}</Link>
          <Link href="/portal">{t('nav.portal')}</Link>
          <Link href="/tools/taste">{t('nav.taste')}</Link>
          <ThemeToggle className="mt-2" />
        </div>
      </div>
      <p className="mx-auto mt-10 max-w-[1240px] border-t border-gold-d/20 pt-6 text-sm text-mist/70">
        &copy; Addis Exporter. {t('footer.rights')}
      </p>
    </footer>
  )
}
