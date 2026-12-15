import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { JsonLd } from '@/components/JsonLd'
import { Link } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { alternatesFor, breadcrumbLd, socialFor } from '@/lib/seo'
import { SITES } from '@/lib/sites'

type Params = { params: Promise<{ locale: string; site: string }> }

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => SITES.map((s) => ({ locale, site: s.slug })))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, site } = await params
  const s = SITES.find((x) => x.slug === site)
  if (!s) return {}
  const description = `${s.kind}, ${s.place}. ${s.facts.join('. ')}.`
  const path = `/sites/${s.slug}`
  return {
    title: s.name,
    description,
    alternates: alternatesFor(locale, path),
    ...socialFor({ locale, path, title: s.name, description, image: `/og/site/${s.slug}` }),
  }
}

export default async function SitePage({ params }: Params) {
  const { locale, site } = await params
  setRequestLocale(locale)
  const s = SITES.find((x) => x.slug === site)
  if (!s) notFound()
  const t = await getTranslations('pages')
  const tn = await getTranslations()
  return (
    <article>
      <JsonLd
        data={breadcrumbLd(
          [
            { name: tn('nav.home'), path: '/' },
            { name: tn('pages.sites.title'), path: '/sites' },
            { name: s.name, path: `/sites/${s.slug}` },
          ],
          locale,
        )}
      />
      <section className="relative isolate flex min-h-[60svh] items-end overflow-hidden bg-canopy text-mist">
        <img
          src={`/media/${s.image}.webp`}
          alt=""
          width={880}
          height={1100}
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-canopy via-canopy/80 via-40% to-transparent" />
        <div className="mx-auto w-full max-w-[1240px] px-4 pb-12 sm:px-[5vw]">
          <p className="text-gold-d">
            {s.kind} &middot; {s.place}
          </p>
          <h1 className="mt-2 text-[clamp(40px,6vw,80px)]">{s.name}</h1>
        </div>
      </section>
      <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-[5vw]">
        <h2 className="text-3xl">{t('site.facts')}</h2>
        <ul className="mt-4 max-w-[60ch] divide-y divide-black/10">
          {s.facts.map((f) => (
            <li key={f} className="py-3">
              {f}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-muted">{t('site.source')}</p>
        <Link href="/sites" className="mt-8 inline-block rounded-full border border-ink px-5 py-2">
          {t('sites.title')}
        </Link>
      </div>
    </article>
  )
}
