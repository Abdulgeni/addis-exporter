import { getTranslations, setRequestLocale } from 'next-intl/server'
import { HomeFilm } from '@/components/HomeFilm'
import { OriginMap } from '@/components/home/OriginMap'
import { StatsStrip } from '@/components/home/StatsStrip'
import { JsonLd } from '@/components/JsonLd'
import { pageMetadata } from '@/components/PageShell'
import { ButtonLink, Photo, Section } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { FILM, PHOTO } from '@/lib/media'
import { organizationLd, websiteLd } from '@/lib/seo'
import { SITES } from '@/lib/sites'

export const generateMetadata = pageMetadata('home')

const GERA = SITES.filter((s) => s.place.includes('Gera')).map((s) => s.name)
const SOUTH = SITES.filter((s) => !s.place.includes('Gera')).map((s) => s.name)

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale })
  const chapters = (t.raw('film.chapters') as { kicker: string; title: string; text: string }[]).map((c, i) => ({
    ...c,
    ...FILM[i],
  }))
  const cards = [
    { k: 'local', href: '/services/local', photo: PHOTO.mill },
    { k: 'international', href: '/services/international', photo: PHOTO.visits },
  ] as const
  return (
    <>
      <div aria-hidden="true" className="page-tex pb-p-espresso" />
      <div aria-hidden="true" className="page-wash" />
      <JsonLd data={[organizationLd(), websiteLd()]} />
      <section className="relative isolate flex min-h-[78svh] items-end overflow-hidden bg-canopy text-mist">
        <picture>
          <source media="(max-width:700px)" srcSet="/media/h0-canopy-640p.webp" width={640} height={800} />
          <img
            src="/media/h0-canopy-1920.webp"
            alt={PHOTO.canopy.alt}
            width={1920}
            height={1200}
            fetchPriority="high"
            className="kb absolute inset-0 -z-10 h-full w-full object-cover"
          />
        </picture>
        {/* The looping film sits over the still. It never loads under reduced motion or on a metered connection,
            and the still underneath is what the browser paints first, so the largest paint is unaffected. */}
        {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: it has no controls, so nothing in it can take focus */}
        <video
          aria-hidden="true"
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          poster="/media/hero-loop-poster.webp"
          className="hero-film ph-45 absolute inset-0 -z-10 h-full w-full object-cover"
        >
          <source src="/media/hero-loop.webm" type="video/webm" />
          <source src="/media/hero-loop.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-canopy via-canopy/70 via-55% to-transparent" />
        <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 sm:px-[5vw]">
          <h1 className="max-w-[16ch] text-[clamp(44px,7vw,96px)] leading-[0.98]">{t('pages.home.title')}</h1>
          <p className="mt-5 max-w-[56ch] text-lg text-mist/90">{t('pages.home.lead')}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href="/coffee">{t('pages.home.cta1')}</ButtonLink>
            <Link
              href="/visits"
              className="inline-flex min-h-11 items-center rounded-full border border-gold-d px-6 py-3 font-medium text-gold-d"
            >
              {t('pages.home.cta2')}
            </Link>
          </div>
        </div>
      </section>

      <StatsStrip
        title={t('stats.title')}
        certsTitle={t('stats.certsTitle')}
        certs={t('stats.certs')}
        stats={[
          { id: 'since', value: 1972, label: t('stats.since'), plain: true },
          { id: 'years', value: new Date().getFullYear() - 1972, label: t('stats.years') },
          { id: 'sites', value: SITES.length, label: t('stats.sites') },
          { id: 'languages', value: 3, label: t('stats.languages') },
        ]}
      />

      <HomeFilm
        title={t('home.filmTitle')}
        intro={t('home.filmIntro')}
        chapters={chapters}
        chapterLabel={t.raw('film.chapterLabel') as string}
        deviceLabel={t('film.device')}
      />

      <Section id="origin" title={t('originMap.title')}>
        <OriginMap geraSites={GERA} southSites={SOUTH} />
      </Section>

      <Section id="what" title={t('home.whatWeDo')}>
        <div className="grid gap-8 md:grid-cols-2">
          {cards.map((c) => (
            <article key={c.k} className="lift overflow-hidden card-tex rounded-2xl border border-black/10 bg-white">
              <Photo photo={c.photo} sizes="(min-width: 768px) 600px, 100vw" />
              <div className="p-6">
                <h3 className="text-3xl">{t(`servicesHub.${c.k}.title`)}</h3>
                <p className="mt-3 text-lg">{t(`servicesHub.${c.k}.text`)}</p>
                <div className="mt-5">
                  <ButtonLink href={c.href}>{t(`servicesHub.${c.k}.cta`)}</ButtonLink>
                </div>
              </div>
            </article>
          ))}
        </div>
      </Section>

      <Section id="sites" title={t('pages.sites.title')} tone="dark">
        <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 sm:-mx-[5vw] sm:px-[5vw]">
          {SITES.map((s) => (
            <li key={s.slug} className="w-[240px] shrink-0 snap-start">
              <Link href={`/sites/${s.slug}`} className="block overflow-hidden rounded-xl bg-canopy-2">
                <img
                  src={`/media/${s.image}.webp`}
                  alt=""
                  width={880}
                  height={1100}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full"
                />
                <span className="block px-4 py-3">
                  <span className="block font-medium">{s.name}</span>
                  <span className="block text-sm text-mist/70">{s.place}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="direct" title={t('home.directTitle')}>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="max-w-[60ch] text-lg">{t('home.directText')}</p>
            <div className="mt-6">
              <ButtonLink href="/projects/addis-direct">{t('home.directCta')}</ButtonLink>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl">
            <Photo photo={PHOTO.direct} />
          </div>
        </div>
      </Section>

      <Section id="taste" title={t('home2.tasteTitle')}>
        <p className="mb-6 max-w-[60ch] text-lg">{t('home2.tasteText')}</p>
        <ButtonLink href="/tools/taste">{t('taste.cta')}</ButtonLink>
      </Section>

      <Section id="contact" title={t('home.contactTitle')} tone="dark">
        <ButtonLink href="/contact">{t('pages.contact.title')}</ButtonLink>
      </Section>
    </>
  )
}
