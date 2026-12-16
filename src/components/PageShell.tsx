import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { BackdropArt } from '@/components/Backdrop'
import { JsonLd } from '@/components/JsonLd'
import { PAGE_BACKDROP, PAGE_PHOTO } from '@/lib/backdrops'
import { type PageKey, pageByKey } from '@/lib/pages'
import { alternatesFor, breadcrumbLd, socialFor } from '@/lib/seo'

const BUILT = new Set(['M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12'])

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
  const kind = PAGE_BACKDROP[pageKey]
  const photo = PAGE_PHOTO[pageKey]
  // Dense repeating drawings are drawn fainter so they never fight the heading and the lead text.
  const dense = kind === 'weave' || kind === 'hex' || kind === 'dotgrid' || kind === 'diag' || kind === 'beans'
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
      <section className="relative isolate overflow-hidden bg-canopy px-4 pt-20 pb-16 text-mist sm:px-[5vw]">
        {photo ? (
          <img
            src={`/media/${photo}.webp`}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            fetchPriority="low"
            className="absolute inset-0 -z-30 h-full w-full object-cover opacity-30 saturate-50"
          />
        ) : null}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-20 bg-[linear-gradient(105deg,var(--color-canopy)_8%,rgb(14_42_31/0.82)_55%,rgb(14_42_31/0.55))]"
        />
        {kind ? (
          <BackdropArt kind={kind} id="hero" className={`-z-10 ${dense ? 'text-gold-d/20' : 'text-gold-d/35'}`} />
        ) : null}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(60%_90%_at_88%_0%,rgb(217_182_110/0.22),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 -z-10 h-px bg-gradient-to-r from-transparent via-gold-d/70 to-transparent"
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
      {children ? (
        <div className="relative isolate overflow-hidden">
          {kind ? (
            <BackdropArt
              kind={kind}
              id="body"
              className={`-z-10 ${dense ? 'text-roast/[0.05]' : 'text-roast/[0.07]'}`}
            />
          ) : null}
          <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-[5vw]">{children}</div>
        </div>
      ) : null}
    </>
  )
}
