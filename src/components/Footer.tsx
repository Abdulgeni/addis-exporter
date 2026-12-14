import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'

export function Footer() {
  const t = useTranslations()
  return (
    <footer className="bg-[#07150f] px-4 py-14 text-mist sm:px-[5vw]">
      <div className="mx-auto grid max-w-[1240px] gap-10 md:grid-cols-3">
        <div>
          <img src="/brand/logo-white.svg" alt={t('meta.siteName')} width={600} height={401} className="mb-5 w-48" />
          <p className="text-gold-d">{t('footer.roles')}</p>
        </div>
        <div className="space-y-2 text-[15px]">
          <p>+251 90 334 0405</p>
          <p>coffee@addisexporter.com</p>
          <p>@addisexporter on Instagram, Facebook and X</p>
        </div>
        <div className="flex flex-col gap-2 text-[15px]">
          <Link href="/legal/privacy">{t('nav.privacy')}</Link>
          <Link href="/legal/terms">{t('nav.terms')}</Link>
          <Link href="/portal">{t('nav.portal')}</Link>
        </div>
      </div>
      <p className="mx-auto mt-10 max-w-[1240px] border-t border-gold-d/20 pt-6 text-sm text-mist/70">
        &copy; Addis Exporter. {t('footer.rights')}
      </p>
    </footer>
  )
}
