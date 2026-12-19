import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { AddToBox } from '@/components/box/AddToBox'
import { Copy } from '@/components/Copy'
import { FlavourRadar } from '@/components/FlavourRadar'
import { JsonLd } from '@/components/JsonLd'
import { lotRows } from '@/components/LotFacts'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { FLAVOUR_AXES } from '@/lib/constants'
import { getLot } from '@/lib/lots'
import { alternatesFor, breadcrumbLd, socialFor } from '@/lib/seo'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ locale: string; lotId: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, lotId } = await params
  const lot = await getLot(locale as Locale, lotId)
  if (!lot) return {}
  const title = `${lot.lotId} · ${lot.name}`
  const path = `/coffee/${lot.lotId}`
  return {
    title,
    alternates: alternatesFor(locale, path),
    ...socialFor({ locale, path, title, image: `/og/lot/${lot.lotId}` }),
  }
}

export default async function Passport({ params }: Props) {
  const { locale, lotId } = await params
  setRequestLocale(locale)
  const lot = await getLot(locale as Locale, lotId)
  if (!lot) notFound()
  const t = await getTranslations('lot')
  const tn = await getTranslations()
  const o = await getTranslations('offer')
  const rows = await lotRows(lot)
  const labels = Object.fromEntries(FLAVOUR_AXES.map((a) => [a, t(`axes.${a}`)]))
  const hasProfile = FLAVOUR_AXES.some((a) => lot.flavour[a] !== null)
  return (
    <article className="mx-auto max-w-[1240px] px-4 py-12 sm:px-[5vw]">
      <JsonLd
        data={breadcrumbLd(
          [
            { name: tn('nav.home'), path: '/' },
            { name: tn('pages.coffee.title'), path: '/coffee' },
            { name: `${lot.lotId} · ${lot.name}`, path: `/coffee/${lot.lotId}` },
          ],
          locale,
        )}
      />
      <Link href="/coffee" className="text-sm underline underline-offset-4">
        {t('back')}
      </Link>
      <p className="mt-6 text-sm uppercase tracking-[0.14em] text-black/65">
        {t('passport')} · <span className="font-mono normal-case">{lot.lotId}</span>
      </p>
      <h1 className="mt-2 text-[clamp(34px,5vw,64px)] leading-tight">
        {lot.name}
        {lot.name !== lot.process ? (
          <span className="text-black/60"> · {o(`processValues.${lot.process}`)}</span>
        ) : null}
      </h1>
      {lot.illustrative ? (
        <p className="mt-4 inline-block rounded-full border border-black/30 px-3 py-1 text-sm">{o('illustrative')}</p>
      ) : null}
      {lot.illustrative ? (
        <p className="mt-3 max-w-[64ch] text-black/75">
          <Copy>{t('illustrativeNote')}</Copy>
        </p>
      ) : null}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="overview">
          <h2 id="overview" className="text-2xl">
            {t('overview')}
          </h2>
          <dl className="mt-4 divide-y divide-black/10 card-tex rounded-2xl border border-black/10 bg-white">
            {rows.map((r) => (
              <div key={r.label} className="grid gap-1 px-5 py-3 sm:grid-cols-[200px_1fr]">
                <dt className="text-black/65">{r.label}</dt>
                <dd className="font-medium">{r.value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <aside className="grid content-start gap-6">
          {hasProfile ? (
            <section aria-labelledby="flav" className="card-tex rounded-2xl border border-black/10 bg-white p-5">
              <h2 id="flav" className="text-2xl">
                {t('flavour')}
              </h2>
              <div className="mt-4 text-roast">
                <FlavourRadar values={lot.flavour} labels={labels} ariaLabel={t('radarLabel', { lot: lot.lotId })} />
              </div>
            </section>
          ) : null}
          <div className="grid gap-4">
            <AddToBox
              lotId={lot.lotId}
              name={lot.name}
              process={lot.process}
              disabled={!lot.sampleAvailable || lot.status === 'sold'}
            />
            <a
              href={`/api/spec/${lot.lotId}`}
              className="inline-flex min-h-11 w-fit items-center rounded-full bg-canopy px-5 py-2 font-medium text-mist"
            >
              {t('specSheet')}
            </a>
            <p className="text-sm text-black/65">{t('specNote')}</p>
          </div>
        </aside>
      </div>
    </article>
  )
}
