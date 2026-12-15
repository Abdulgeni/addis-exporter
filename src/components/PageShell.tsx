import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { type PageKey, pageByKey } from '@/lib/pages'

const BUILT = new Set(['M3', 'M4', 'M5', 'M6', 'M7', 'M8'])

type Params = { params: Promise<{ locale: string }> }

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export function pageMetadata(key: PageKey) {
  return async ({ params }: Params): Promise<Metadata> => {
    const { locale } = await params
    const t = await getTranslations({ locale, namespace: `pages.${key}` })
    const { path } = pageByKey(key)
    const suffix = path === '/' ? '' : path
    return {
      title: t('title'),
      description: t('lead'),
      alternates: {
        canonical: `${SITE}/${locale}${suffix}`,
        languages: Object.fromEntries(routing.locales.map((l) => [l, `${SITE}/${l}${suffix}`])),
      },
    }
  }
}

export async function PageShell({
  pageKey,
  params,
  children,
}: { pageKey: PageKey; children?: React.ReactNode } & Params) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations()
  const { module } = pageByKey(pageKey)
  return (
    <>
      <section className="bg-canopy px-4 pt-16 pb-14 text-mist sm:px-[5vw]">
        <div className="mx-auto max-w-[1240px]">
          <h1 className="text-[clamp(38px,5.4vw,72px)] leading-[1.02]">{t(`pages.${pageKey}.title`)}</h1>
          <p className="mt-5 max-w-[60ch] text-lg text-mist/85">{t(`pages.${pageKey}.lead`)}</p>
          {BUILT.has(module) ? null : (
            <p className="mt-6 inline-block rounded-full border border-gold-d/60 px-3 py-1 text-sm text-gold-d">
              {t('common.comingIn', { module })}
            </p>
          )}
        </div>
      </section>
      {children ? <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-[5vw]">{children}</div> : null}
    </>
  )
}
