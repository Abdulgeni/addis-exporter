import { getTranslations } from 'next-intl/server'
import { ProcessMotif } from '@/components/ProcessMotif'
import { Link } from '@/i18n/navigation'
import { PROCESS_PHOTO } from '@/lib/backdrops'
import { type PublicLot, priceLine } from '@/lib/offer'
import { AddToBox } from './box/AddToBox'

const STATUS_STYLE: Record<PublicLot['status'], string> = {
  available: 'bg-[#dfeedd] text-[#1f4d2a]',
  reserved: 'bg-[#f7e9c8] text-[#5a410c]',
  sold: 'bg-[#e6e6e6] text-[#444]',
}

export async function LotCard({ lot, withCompare = true }: { lot: PublicLot; withCompare?: boolean }) {
  const t = await getTranslations('offer')
  const price = priceLine(lot, t('priceOnRequest'))
  // the card shows what its process is: water for washed, cherries for natural, a pour for honey, embers for experimental
  const key = lot.process.charAt(0).toUpperCase() + lot.process.slice(1).toLowerCase()
  const photo = PROCESS_PHOTO[key]
  const photoClass = photo ? `cp-${photo}` : ''

  return (
    <article
      className={`lift card-tex relative flex flex-col rounded-2xl border border-black/10 bg-white p-5 ${photoClass}`}
      aria-labelledby={`lot-${lot.lotId}`}
    >
      <ProcessMotif process={lot.process} />
      {photo ? (
        // decorative: the photograph shows the process, which the card also states in words
        <img
          src={`/media/${photo}.webp`}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="-mx-5 -mt-5 mb-4 h-32 w-[calc(100%+2.5rem)] max-w-none object-cover"
        />
      ) : null}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className={`rounded-full px-3 py-1 ${STATUS_STYLE[lot.status]}`}>{t(`statusValues.${lot.status}`)}</span>
        {lot.illustrative ? (
          <span className="rounded-full border border-black/30 px-3 py-1">{t('illustrative')}</span>
        ) : null}
        <span className="ml-auto font-mono text-black/70">{lot.lotId}</span>
      </div>
      <h2 id={`lot-${lot.lotId}`} className="mt-3 text-2xl">
        {lot.name}
        {lot.name !== lot.process ? (
          <span className="text-black/60"> · {t(`processValues.${lot.process}`)}</span>
        ) : null}
      </h2>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
        <div>
          <dt className="text-black/65">{t('scoreLabel')}</dt>
          <dd className="text-xl font-medium">{lot.score ?? '–'}</dd>
        </div>
        <div>
          <dt className="text-black/65">{t('grade')}</dt>
          <dd className="text-xl font-medium">{lot.grade ?? '–'}</dd>
        </div>
        <div>
          <dt className="text-black/65">{t('bags')}</dt>
          <dd className="text-xl font-medium">{lot.bags ?? '–'}</dd>
        </div>
      </dl>
      {lot.notes.length ? <p className="mt-3 text-black/80">{lot.notes.join(' · ')}</p> : null}
      <p className="mt-3 text-sm">
        {lot.isTokuma ? <span className="block">{t('producerOwned')}</span> : null}
        <span className="block font-medium">{price}</span>
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link
          href={`/coffee/${lot.lotId}`}
          className="inline-flex min-h-11 items-center rounded-full bg-canopy px-5 py-2 font-medium text-mist"
        >
          {t('view')}
        </Link>
        <AddToBox
          lotId={lot.lotId}
          name={lot.name}
          process={lot.process}
          disabled={!lot.sampleAvailable || lot.status === 'sold'}
        />
        {withCompare ? (
          <label className="inline-flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="lots" value={lot.lotId} form="compare-form" className="size-5" />
            {t('compare')}
          </label>
        ) : null}
      </div>
    </article>
  )
}
