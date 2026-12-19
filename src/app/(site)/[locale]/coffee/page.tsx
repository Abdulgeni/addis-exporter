import { getTranslations, setRequestLocale } from 'next-intl/server'
import { AutoFilters } from '@/components/AutoFilters'
import { LotCard } from '@/components/LotCard'
import { PageShell, pageMetadata } from '@/components/PageShell'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { PROCESSES } from '@/lib/constants'
import { getLots } from '@/lib/lots'
import { parseFilters } from '@/lib/offer'

export const generateMetadata = pageMetadata('coffee')
// Lots come from the CMS, so the list is rendered on request. Filters are read from the address.
export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function Page({ params, searchParams }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const f = parseFilters(await searchParams)
  const t = await getTranslations('offer')
  const { lots, ok } = await getLots(locale as Locale, f)
  const field = 'min-h-11 rounded-lg border border-black/30 bg-white px-3 py-2'
  return (
    <PageShell pageKey="coffee" params={params}>
      <AutoFilters
        label={t('filters')}
        className="card-tex grid gap-5 rounded-2xl border border-black/10 bg-white p-5 md:grid-cols-4"
      >
        <fieldset className="md:col-span-2">
          <legend className="font-medium">{t('process')}</legend>
          <div className="mt-2 flex flex-wrap gap-4">
            {PROCESSES.map((p) => (
              <label key={p} className="inline-flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  name="process"
                  value={p}
                  defaultChecked={f.process.includes(p)}
                  className="size-5"
                />
                {t(`processValues.${p}`)}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="grid gap-1">
          <span className="font-medium">{t('minScore')}</span>
          <input
            type="number"
            name="minScore"
            min={0}
            max={100}
            step={0.25}
            defaultValue={f.minScore}
            className={field}
            inputMode="decimal"
          />
        </label>
        <label className="grid gap-1">
          <span className="font-medium">{t('sort')}</span>
          <select name="sort" defaultValue={f.sort} className={field}>
            <option value="score">{t('sortScore')}</option>
            <option value="name">{t('sortName')}</option>
            <option value="bags">{t('sortBags')}</option>
          </select>
        </label>
        <label className="inline-flex min-h-11 items-center gap-2 md:col-span-2">
          <input type="checkbox" name="sampleOnly" value="1" defaultChecked={f.sampleOnly} className="size-5" />
          {t('sampleOnly')}
        </label>
        <label className="inline-flex min-h-11 items-center gap-2">
          <input type="checkbox" name="tokuma" value="1" defaultChecked={f.tokuma} className="size-5" />
          {t('tokuma')}
        </label>
        <div className="flex items-end gap-3">
          {/* only for a browser with no JavaScript; AutoFilters hides it once it is running */}
          <button type="submit" className="js-apply min-h-11 rounded-full bg-canopy px-6 py-2 font-medium text-mist">
            {t('apply')}
          </button>
          <Link href="/coffee" className="inline-flex min-h-11 items-center underline underline-offset-4">
            {t('reset')}
          </Link>
        </div>
      </AutoFilters>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-lg font-medium">
          {ok ? t('count', { count: lots.length }) : null}
        </p>
        <form id="compare-form" method="get" action={`/${locale}/coffee/compare`} className="flex items-center gap-3">
          <span className="text-sm text-black/70">{t('compareMax')}</span>
          <button type="submit" className="min-h-11 rounded-full border border-roast px-5 py-2 font-medium">
            {t('compare')}
          </button>
        </form>
      </div>

      {!ok ? (
        <p className="mt-6 rounded-xl bg-[#f7e9c8] p-4 text-[#3d2e0e]">{t('unavailable')}</p>
      ) : lots.length === 0 ? (
        <p className="mt-6 text-lg">{t('empty')}</p>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {lots.map((lot) => (
            <LotCard key={lot.lotId} lot={lot} />
          ))}
        </div>
      )}
      <p className="mt-8 text-sm text-black/65">{t('shareHint')}</p>
    </PageShell>
  )
}
