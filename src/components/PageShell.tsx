import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { JsonLd } from '@/components/JsonLd'
import { type PageKey, pageByKey } from '@/lib/pages'
import { alternatesFor, breadcrumbLd, socialFor } from '@/lib/seo'

const BUILT = new Set(['M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11'])

type Params = { params: Promise<{ locale: string }> }

export function pageMetadata(key: PageKey) {
  return async ({ params }: Params): Promise<Metadata> => {
    const { locale } = await params
    const t = await getTranslations({ locale, namespace: `pages.${key}` })
    const { path } = pageByKey(key)
    return {
      title: t('title'),
      description: t('lead'),
      alternates: alternatesFor(locale, path),
      ...socialFor({ locale, path, title: t('title'), description: t('lead') }),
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
  const { module, path } = pageByKey(pageKey)
  return (
    <>
      {path === '/' ? null : (
        <JsonLd
          data={breadcrumbLd(
            [
              { name: t('nav.home'), path: '/' },
              { name: t(`pages.${pageKey}.title`), path },
            ],
            locale,
          )}
        />
      )}
      <section className="relative isolate overflow-hidden bg-canopy px-4 pt-16 pb-14 text-mist sm:px-[5vw]">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(60%_90%_at_88%_0%,rgb(227_178_122/0.2),transparent_70%)]"
        />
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
