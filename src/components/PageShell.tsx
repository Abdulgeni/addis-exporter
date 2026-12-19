import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { BackdropArt } from '@/components/Backdrop'
import { JsonLd } from '@/components/JsonLd'
import { DENSE, PAGE_BACKDROP } from '@/lib/backdrops'
import { type PageKey, pageByKey } from '@/lib/pages'
import { alternatesFor, breadcrumbLd, socialFor } from '@/lib/seo'

const BUILT = new Set([
  'M3',
  'M4',
  'M5',
  'M6',
  'M7',
  'M8',
  'M9',
  'M10',
  'M11',
  'M12',
  'M13',
  'M14',
  'M15',
  'M16',
  'M17',
])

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
  const back = PAGE_BACKDROP[pageKey]
  const art = back?.art
  // A repeating drawing covers the whole header, so it is drawn fainter than a single scene.
  const dense = art ? DENSE.has(art) : false
  // the page's own photograph stands behind the whole page, with a wash over it so the text reads
  const pageBg = back?.photo ?? 'p-wet'
  const tone = dense ? 'text-jade-d/14' : 'text-jade-d/26'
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
      <div aria-hidden="true" className={`page-tex pb-${pageBg}`} />
      <div aria-hidden="true" className="page-wash" />
      <section className="grain relative isolate overflow-hidden bg-canopy px-4 pt-24 pb-20 text-mist sm:px-[5vw]">
        {back?.photo ? (
          <>
            <img
              src={`/media/${back.photo}.webp`}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              fetchPriority="low"
              className={`photo-hero drift ph-${back.bright ?? 65} absolute inset-0 -z-30 h-full w-full object-cover`}
            />
            {/* a tint for brand cohesion, then a scrim that darkens the side the heading sits on */}
            <div aria-hidden="true" className="absolute inset-0 -z-30 bg-canopy-2/35 mix-blend-color" />
            <div
              aria-hidden="true"
              className={`absolute inset-0 -z-30 ${back.video ? 'bg-[linear-gradient(100deg,rgb(22_16_11/0.97)_0%,rgb(22_16_11/0.95)_55%,rgb(22_16_11/0.6)_100%)]' : 'bg-[linear-gradient(100deg,rgb(22_16_11/0.93)_0%,rgb(22_16_11/0.78)_46%,rgb(22_16_11/0.24)_100%)]'}`}
            />
          </>
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-20 bg-[linear-gradient(100deg,var(--color-canopy)_4%,rgb(22_16_11/0.88)_52%,rgb(22_16_11/0.66))]"
          />
        )}
        {/* the drifting colour fields: full strength on a page with no photograph, a quarter of it over one */}
        <div aria-hidden="true" className={`aurora -z-[15] ${back?.photo ? 'opacity-25' : ''}`}>
          <i />
          <i />
          <i />
        </div>
        {back?.video ? (
          // biome-ignore lint/a11y/noAriaHiddenOnFocusable: it has no controls, so nothing in it can take focus
          <video
            aria-hidden="true"
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            poster={`/media/${back.video}-poster.webp`}
            className={`hero-film ph-${back.videoBright ?? 55} absolute inset-0 -z-30 h-full w-full object-cover`}
          >
            <source src={`/media/${back.video}.webm`} type="video/webm" />
            <source src={`/media/${back.video}.mp4`} type="video/mp4" />
          </video>
        ) : null}
        {art && !back?.photo ? <BackdropArt kind={art} id="hero" className={`drift -z-10 ${tone}`} /> : null}
        <div aria-hidden="true" className="hairline absolute inset-x-0 bottom-0 -z-10 h-px" />
        <div className="relative mx-auto max-w-[1240px]">
          <h1 className="text-[clamp(40px,5.8vw,78px)] leading-[1.0] tracking-[-0.02em]">
            {t(`pages.${pageKey}.title`)}
          </h1>
          <p
            className={`mt-6 max-w-[58ch] text-[1.0625rem] leading-relaxed sm:text-lg ${back?.video ? 'text-mist' : 'text-mist/80'}`}
          >
            {t(`pages.${pageKey}.lead`)}
          </p>
          {BUILT.has(module) ? null : (
            <p className="mt-6 inline-block rounded-full border border-gold-d/60 px-3 py-1 text-sm text-gold-d">
              {t('common.comingIn', { module })}
            </p>
          )}
        </div>
      </section>
      {children ? (
        <div className={`relative isolate overflow-hidden ${back?.texture === 'paper' ? 'paper' : ''}`}>
          {art ? (
            <BackdropArt
              kind={art}
              id="body"
              className={`-z-10 ${dense ? 'text-roast/[0.04]' : 'text-roast/[0.06]'}`}
            />
          ) : null}
          <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-[5vw]">{children}</div>
        </div>
      ) : null}
    </>
  )
}
