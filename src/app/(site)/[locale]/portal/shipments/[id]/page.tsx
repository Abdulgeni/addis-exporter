import config from '@payload-config'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getPayload } from 'payload'
import { Copy } from '@/components/Copy'
import { DownloadReadings } from '@/components/DownloadReadings'
import { PageShell, pageMetadata } from '@/components/PageShell'
import { cellClass, PortalSection } from '@/components/portal-ui'
import { ReadingsChart } from '@/components/ReadingsChart'
import { SessionBar } from '@/components/SessionBar'
import { Link, redirect } from '@/i18n/navigation'
import { summariseReadings } from '@/lib/portal'
import { loadShipment, MAX_PORTAL_READINGS } from '@/lib/portal-data'
import { sessionUser } from '@/lib/session'
import { eatStamp } from '@/lib/trace-sim'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ locale: string; id: string }> }

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { ...(await pageMetadata('portal')(props)), robots: { index: false, follow: false } }
}

const TABLE_ROWS = 100

export default async function Page({ params }: Props) {
  const { locale, id } = await params
  setRequestLocale(locale)
  if (!/^\d{1,9}$/.test(id)) notFound()

  const payload = await getPayload({ config })
  const user = await sessionUser(payload, await headers())
  if (!user) return redirect({ href: '/portal', locale })

  // Not found and not yours look the same, so the page cannot be used to find out which shipments exist.
  const shipment = await loadShipment(payload, user, Number(id))
  if (!shipment) notFound()

  const t = await getTranslations('portal')
  const sum = summariseReadings(shipment.readings)
  const stamp = (iso: string) => `${eatStamp(Date.parse(iso))} EAT`
  const range = (r: { min: number; max: number; latest: number } | null, unit: string, d: number) =>
    r
      ? `${r.min.toFixed(d)} to ${r.max.toFixed(d)} ${unit}, ${t('shipment.latest').toLowerCase()} ${r.latest.toFixed(d)} ${unit}`
      : '-'
  const recent = shipment.readings.slice(-TABLE_ROWS).reverse()
  const status = t.has(`status.${shipment.status}`) ? t(`status.${shipment.status}`) : shipment.status

  return (
    <PageShell pageKey="portal" params={params}>
      <SessionBar user={user} />
      <p className="mb-6">
        <Link href="/portal" className="font-medium text-roast underline underline-offset-4">
          {t('shipment.back')}
        </Link>
      </p>
      <div className="grid gap-8">
        <PortalSection id="s-head" title={t('shipment.title', { device: shipment.deviceId })}>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
            <dt className="font-medium">{t('shipment.route')}</dt>
            <dd>{shipment.route || '-'}</dd>
            <dt className="font-medium">{t('shipment.contract')}</dt>
            <dd>{shipment.contractRef || '-'}</dd>
            <dt className="font-medium">{t('shipment.status')}</dt>
            <dd>{status}</dd>
          </dl>
        </PortalSection>

        {sum.count === 0 ? (
          <PortalSection id="s-empty" title={t('shipment.summary')}>
            <p>{t('shipment.empty')}</p>
            <p className="mt-2 text-sm text-black/70">
              <Copy>{t('shipment.liveNote')}</Copy>
            </p>
          </PortalSection>
        ) : (
          <>
            <PortalSection id="s-sum" title={t('shipment.summary')}>
              <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
                <dt className="font-medium">{t('shipment.count')}</dt>
                <dd>{sum.count.toLocaleString('en-US')}</dd>
                <dt className="font-medium">{t('shipment.period')}</dt>
                <dd>
                  {sum.first ? stamp(sum.first) : ''} to {sum.last ? stamp(sum.last) : ''}
                </dd>
                <dt className="font-medium">{t('shipment.temperature')}</dt>
                <dd>{range(sum.temperature, '°C', 1)}</dd>
                <dt className="font-medium">{t('shipment.humidity')}</dt>
                <dd>{range(sum.humidity, '%', 0)}</dd>
                <dt className="font-medium">{t('shipment.position')}</dt>
                <dd>
                  {sum.position
                    ? `${sum.position.lat.toFixed(3)}, ${sum.position.lng.toFixed(3)}`
                    : t('shipment.noPosition')}
                </dd>
              </dl>
              {shipment.truncated ? (
                <p className="mt-4 font-medium">{t('shipment.truncated', { max: MAX_PORTAL_READINGS })}</p>
              ) : null}
            </PortalSection>

            <PortalSection id="s-charts" title={t('shipment.title', { device: shipment.deviceId })}>
              <div className="grid gap-8">
                <ReadingsChart
                  id="chart-temp"
                  readings={shipment.readings}
                  k="temperatureC"
                  title={t('shipment.chartTemp')}
                  unit="°C"
                  color="#b3122e"
                  fixed={1}
                />
                <ReadingsChart
                  id="chart-rh"
                  readings={shipment.readings}
                  k="humidityRH"
                  title={t('shipment.chartHum')}
                  unit="%"
                  color="#276e50"
                  fixed={0}
                />
              </div>
              <div className="mt-6">
                <DownloadReadings shipmentId={shipment.id} deviceId={shipment.deviceId} />
              </div>
              <details className="mt-6">
                <summary className="min-h-11 cursor-pointer py-2 font-medium">{t('shipment.table')}</summary>
                <p className="my-2 text-sm text-black/70">{t('shipment.tableNote', { count: recent.length })}</p>
                <table className="w-full border-collapse text-left text-sm sm:text-[15px]">
                  <caption className="sr-only">{t('shipment.table')}</caption>
                  <thead>
                    <tr>
                      {[t('shipment.time'), '°C', '%', 'lat', 'lng'].map((h) => (
                        <th key={h} scope="col" className="py-2 pr-3 font-medium">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((r) => (
                      <tr key={r.at}>
                        <td className={cellClass}>{eatStamp(Date.parse(r.at))}</td>
                        <td className={cellClass}>{r.temperatureC?.toFixed(1) ?? ''}</td>
                        <td className={cellClass}>{r.humidityRH?.toFixed(0) ?? ''}</td>
                        <td className={cellClass}>{r.lat?.toFixed(3) ?? ''}</td>
                        <td className={cellClass}>{r.lng?.toFixed(3) ?? ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </PortalSection>
          </>
        )}
      </div>
    </PageShell>
  )
}
