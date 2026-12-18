import config from '@payload-config'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getPayload } from 'payload'
import { BuyerDashboard } from '@/components/BuyerDashboard'
import { PageShell, pageMetadata } from '@/components/PageShell'
import { PortalSignIn } from '@/components/PortalSignIn'
import { ProducerDashboard } from '@/components/ProducerDashboard'
import { SessionBar } from '@/components/SessionBar'
import { loadBuyerOverview, loadProducerOverview } from '@/lib/portal-data'
import { sessionUser } from '@/lib/session'

// The page depends on who is signed in, so it is never built ahead of time or shared between visitors.
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { ...(await pageMetadata('portal')(props)), robots: { index: false, follow: false } }
}

export default async function Page({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const payload = await getPayload({ config })
  const user = await sessionUser(payload, await headers())

  if (!user) {
    return (
      <PageShell pageKey="portal" params={params}>
        <PortalSignIn />
      </PageShell>
    )
  }

  const t = await getTranslations('portal')
  return (
    <PageShell pageKey="portal" params={params}>
      <SessionBar user={user} />
      {user.role === 'buyer' ? <BuyerDashboard data={await loadBuyerOverview(payload, user)} /> : null}
      {user.role === 'producer' ? <ProducerDashboard data={await loadProducerOverview(payload, user)} /> : null}
      {user.role === 'admin' ? (
        <p className="card-tex rounded-2xl border border-black/10 bg-white p-6">
          {t('admin.text')}{' '}
          <a href="/admin" className="font-medium text-roast underline underline-offset-4">
            {t('admin.link')}
          </a>
        </p>
      ) : null}
    </PageShell>
  )
}
