import { getTranslations } from 'next-intl/server'
import { PageShell, pageMetadata } from '@/components/PageShell'
import { TasteMatcher } from '@/components/taste/TasteMatcher'
import type { Locale } from '@/i18n/routing'
import { getLots } from '@/lib/lots'
import { parseFilters } from '@/lib/offer'
import type { TasteLot } from '@/lib/taste'

export const generateMetadata = pageMetadata('taste')
// Lots come from the CMS, so the page is rendered on request, like the offer list.
export const dynamic = 'force-dynamic'

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'taste' })
  const { lots } = await getLots(locale as Locale, parseFilters({}))
  // Only what the matcher shows is sent to the browser: no producer, price or exporter fields.
  const light: TasteLot[] = lots.map((l) => ({
    lotId: l.lotId,
    name: l.name,
    process: l.process,
    score: l.score,
    notes: l.notes,
    status: l.status,
    illustrative: l.illustrative,
    flavour: l.flavour,
  }))
  return (
    <PageShell pageKey="taste" params={params}>
      <p className="mb-10 max-w-[68ch] text-lg">{t('intro')}</p>
      <TasteMatcher lots={light} />
    </PageShell>
  )
}
