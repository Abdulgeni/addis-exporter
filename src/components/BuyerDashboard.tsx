import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import type { BuyerOverview, RequestRow } from '@/lib/portal-data'
import { eatStamp } from '@/lib/trace-sim'
import { type PortalRow, PortalSection, PortalTable } from './portal-ui'

const day = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : '')

export async function BuyerDashboard({ data }: { data: BuyerOverview }) {
  const t = await getTranslations('portal')
  const st = (key: string) => (t.has(`status.${key}`) ? t(`status.${key}`) : key)
  const requestRows = (rows: RequestRow[], detail: (r: RequestRow) => string): PortalRow[] =>
    rows.map((r) => ({ key: r.ref, cells: [r.ref, day(r.createdAt), detail(r), st(r.status)] }))

  return (
    <div className="grid gap-8">
      <PortalSection id="p-contracts" title={t('buyer.contracts.title')}>
        {data.contracts.length === 0 ? (
          <p>{t('buyer.contracts.empty')}</p>
        ) : (
          <PortalTable
            caption={t('buyer.contracts.title')}
            head={[t('buyer.contracts.ref'), t('buyer.contracts.status'), t('buyer.contracts.lots')]}
            rows={data.contracts.map((c) => ({
              key: String(c.id),
              cells: [
                c.reference,
                st(c.status),
                `${t('buyer.contracts.count', { count: c.lotCount })}${c.lotIds.length > 0 ? ` (${c.lotIds.join(', ')})` : ''}`,
              ],
            }))}
          />
        )}
      </PortalSection>

      <PortalSection id="p-shipments" title={t('buyer.shipments.title')}>
        {data.shipments.length === 0 ? (
          <p>{t('buyer.shipments.empty')}</p>
        ) : (
          <PortalTable
            caption={t('buyer.shipments.title')}
            head={[
              t('buyer.shipments.device'),
              t('buyer.shipments.route'),
              t('buyer.shipments.status'),
              t('buyer.shipments.latest'),
            ]}
            rows={data.shipments.map((s) => ({
              key: String(s.id),
              cells: [
                <Link
                  key="open"
                  href={`/portal/shipments/${s.id}`}
                  aria-label={t('buyer.shipments.openFor', { device: s.deviceId })}
                  className="font-medium text-canopy underline underline-offset-4"
                >
                  {s.deviceId}
                </Link>,
                s.route,
                st(s.status),
                s.latest
                  ? [
                      typeof s.latest.temperatureC === 'number' ? `${s.latest.temperatureC.toFixed(1)} °C` : null,
                      typeof s.latest.humidityRH === 'number' ? `${s.latest.humidityRH.toFixed(0)} %` : null,
                      `${eatStamp(Date.parse(s.latest.at))} EAT`,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : t('buyer.shipments.none'),
              ],
            }))}
          />
        )}
      </PortalSection>

      <PortalSection id="p-samples" title={t('buyer.samples.title')}>
        {data.samples.length === 0 ? (
          <p>{t('buyer.samples.empty')}</p>
        ) : (
          <PortalTable
            caption={t('buyer.samples.title')}
            head={[
              t('buyer.samples.ref'),
              t('buyer.samples.date'),
              t('buyer.samples.items'),
              t('buyer.samples.status'),
            ]}
            rows={requestRows(data.samples, (r) => t('buyer.samples.count', { count: Number(r.detail) }))}
          />
        )}
      </PortalSection>

      <PortalSection id="p-visits" title={t('buyer.visits.title')}>
        {data.visits.length === 0 ? (
          <p>{t('buyer.visits.empty')}</p>
        ) : (
          <PortalTable
            caption={t('buyer.visits.title')}
            head={[
              t('buyer.visits.ref'),
              t('buyer.visits.date'),
              t('buyer.visits.session'),
              t('buyer.visits.confirmed'),
              t('buyer.visits.status'),
            ]}
            rows={data.visits.map((r) => ({
              key: r.ref,
              cells: [
                r.ref,
                day(r.createdAt),
                r.detail,
                r.confirmedDate ? day(r.confirmedDate) : t('buyer.visits.notYet'),
                st(r.status),
              ],
            }))}
          />
        )}
      </PortalSection>

      <PortalSection id="p-quotes" title={t('buyer.quotes.title')}>
        {data.quotes.length === 0 ? (
          <p>{t('buyer.quotes.empty')}</p>
        ) : (
          <PortalTable
            caption={t('buyer.quotes.title')}
            head={[t('buyer.quotes.ref'), t('buyer.quotes.date'), t('buyer.quotes.type'), t('buyer.quotes.status')]}
            rows={requestRows(data.quotes, (r) => r.detail)}
          />
        )}
      </PortalSection>
    </div>
  )
}
