import { getTranslations, setRequestLocale } from 'next-intl/server'
import { pageMetadata } from '@/components/PageShell'
import { Link } from '@/i18n/navigation'
import { PAGES } from '@/lib/pages'

export const generateMetadata = pageMetadata('home')

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations()
  return (
    <>
      <section className="relative isolate flex min-h-[78svh] items-end overflow-hidden bg-canopy text-mist">
        <picture>
          <source media="(max-width:700px)" srcSet="/media/h0-canopy-900p.webp" />
          <img
            src="/media/h0-canopy-1920.webp"
            alt="Shade-grown coffee under forest canopy in the ADDIS Coffee Project landscape"
            width={1920}
            height={1200}
            fetchPriority="high"
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />
        </picture>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-canopy via-canopy/40 to-transparent" />
        <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 sm:px-[5vw]">
          <h1 className="max-w-[16ch] text-[clamp(44px,7vw,96px)] leading-[0.98]">{t('pages.home.title')}</h1>
          <p className="mt-5 max-w-[56ch] text-lg text-mist/90">{t('pages.home.lead')}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/coffee" className="rounded-full bg-cherry px-6 py-3 font-medium text-white">
              {t('pages.home.cta1')}
            </Link>
            <Link href="/visits" className="rounded-full border border-gold-d px-6 py-3 font-medium text-gold-d">
              {t('pages.home.cta2')}
            </Link>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-[1240px] px-4 py-16 sm:px-[5vw]">
        <h2 className="text-4xl">{t('common.allPages')}</h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PAGES.filter((p) => p.key !== 'home').map((p) => (
            <li key={p.key}>
              <Link
                href={p.path}
                className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-5 py-4 hover:border-cherry"
              >
                <span>{t(`pages.${p.key}.title`)}</span>
                <span className="text-sm text-muted">{p.module}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
