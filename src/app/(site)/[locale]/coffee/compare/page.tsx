import { getTranslations, setRequestLocale } from 'next-intl/server'
import { lotRows } from '@/components/LotFacts'
import { PageShell } from '@/components/PageShell'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { getLotsByLotIds } from '@/lib/lots'
import { parseCompare } from '@/lib/offer'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function Compare({ params, searchParams }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const ids = parseCompare((await searchParams).lots)
  const lots = await getLotsByLotIds(locale as Locale, ids)
  const t = await getTranslations('compare')
  const o = await getTranslations('offer')
  const lt = await getTranslations('lot')
  const tables = await Promise.all(lots.map((l) => lotRows(l)))
  return (
    <PageShell pageKey="coffee" params={params}>
      <h2 className="text-3xl">{t('title')}</h2>
      <p className="mt-2 text-black/75">{t('lead')}</p>
      {lots.length === 0 ? (
        <p className="mt-6 text-lg">{t('none')}</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <caption className="sr-only">{t('title')}</caption>
            <thead>
              <tr>
                <th scope="col" className="p-3 text-black/65">
                  {t('row')}
                </th>
                {lots.map((l) => (
                  <th key={l.lotId} scope="col" className="p-3 align-top">
                    <Link href={`/coffee/${l.lotId}`} className="underline underline-offset-4">
                      {l.name}
                    </Link>
                    <span className="block font-mono text-sm font-normal text-black/65">{l.lotId}</span>
                    {l.illustrative ? <span className="text-sm font-normal">{o('illustrative')}</span> : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tables[0]?.map((row, i) => (
                <tr key={row.label} className="border-t border-black/10">
                  <th scope="row" className="p-3 font-normal text-black/65">
                    {row.label}
                  </th>
                  {tables.map((tbl, c) => (
                    <td key={lots[c].lotId} className="p-3 font-medium">
                      {tbl[i].value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-8">
        <Link href="/coffee" className="underline underline-offset-4">
          {lt('back')}
        </Link>
      </p>
    </PageShell>
  )
}
