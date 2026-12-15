import { getTranslations } from 'next-intl/server'
import { type PublicLot, priceLine } from '@/lib/offer'

/** The facts of a lot as label/value rows. One place, so the passport and the compare table never disagree. */
export async function lotRows(lot: PublicLot): Promise<{ label: string; value: string }[]> {
  const t = await getTranslations('lot')
  const o = await getTranslations('offer')
  const tv = t('toVerify')
  const dash = (v: string | number | null | undefined, unit = '') =>
    v === null || v === undefined || v === '' ? '–' : `${v}${unit}`
  const producer = lot.isTokuma
    ? lot.producerName
      ? `${t('tokumaProducer')} · ${lot.producerName}`
      : t('tokumaProducer')
    : (lot.producerName ?? t('producerWithheld'))
  return [
    { label: o('scoreLabel'), value: dash(lot.score) },
    { label: o('grade'), value: dash(lot.grade) },
    { label: o('process'), value: o(`processValues.${lot.process}`) },
    { label: o('status'), value: o(`statusValues.${lot.status}`) },
    { label: t('site'), value: dash(lot.siteName) },
    { label: t('producer'), value: producer },
    { label: t('exporter'), value: t(`exporterValues.${lot.exporterOfRecord}`) },
    { label: t('pricing'), value: priceLine(lot, o('priceOnRequest')) },
    { label: t('elevation'), value: lot.elevation && lot.elevation !== 'To verify' ? lot.elevation : tv },
    { label: t('harvest'), value: dash(lot.harvest) },
    { label: t('moisture'), value: dash(lot.moisture, ' %') },
    { label: t('waterActivity'), value: dash(lot.waterActivity) },
    { label: t('bagsAvailable'), value: dash(lot.bags) },
    { label: t('packing'), value: dash(lot.bagType) },
    { label: o('notesLabel'), value: lot.notes.length ? lot.notes.join(' · ') : '–' },
  ]
}
