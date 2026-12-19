import { getTranslations } from 'next-intl/server'
import { Copy } from '@/components/Copy'
import type { ProducerOverview } from '@/lib/portal-data'
import { LotEditForm } from './LotEditForm'
import { cellClass, PortalSection } from './portal-ui'

export async function ProducerDashboard({ data }: { data: ProducerOverview }) {
  const t = await getTranslations('portal')
  const st = (key: string) => (t.has(`status.${key}`) ? t(`status.${key}`) : key)
  const yn = (v: boolean) => (v ? t('yes') : t('no'))

  if (!data.producer)
    return <p className="card-tex rounded-2xl border border-black/10 bg-white p-6">{t('producer.none')}</p>
  const p = data.producer
  return (
    <div className="grid gap-8">
      <PortalSection id="p-profile" title={t('producer.profile.title')}>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
          <dt className="font-medium">{t('producer.profile.name')}</dt>
          <dd>{p.name}</dd>
          <dt className="font-medium">{t('producer.profile.collective')}</dt>
          <dd>{p.collective || '-'}</dd>
          <dt className="font-medium">{t('producer.profile.consent')}</dt>
          <dd>{yn(p.consentOnFile)}</dd>
          <dt className="font-medium">{t('producer.profile.nameShown')}</dt>
          <dd>{yn(p.showName)}</dd>
        </dl>
        <p className="mt-4 text-sm text-black/70">
          <Copy>{t('producer.profile.note')}</Copy>
        </p>
      </PortalSection>

      <PortalSection id="p-lots" title={t('producer.lots.title')}>
        <p className="mb-4">{t('producer.lots.hint')}</p>
        {data.lots.length === 0 ? (
          <p>{t('producer.lots.empty')}</p>
        ) : (
          <ul className="grid gap-4">
            {data.lots.map((l) => (
              <li key={l.id} className={`${cellClass} grid gap-3`}>
                <div>
                  <p className="font-medium">
                    {l.lotId}
                    {l.name ? `: ${l.name}` : ''}
                  </p>
                  <p className="text-sm text-black/70">
                    {[
                      `${t('producer.lots.process')}: ${l.process}`,
                      l.score != null ? `${t('producer.lots.score')}: ${l.score}` : null,
                      `${t('producer.lots.live')}: ${yn(l.published)}`,
                      `${t('producer.lots.signoff')}: ${st(l.signOffStatus)}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <LotEditForm id={l.id} lotId={l.lotId} bags={l.bags} status={l.status} />
              </li>
            ))}
          </ul>
        )}
      </PortalSection>

      <PortalSection id="p-bookings" title={t('producer.bookings.title')}>
        <p>
          <Copy>{t('producer.bookings.text')}</Copy>
        </p>
      </PortalSection>
    </div>
  )
}
