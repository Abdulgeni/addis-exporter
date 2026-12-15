import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PageShell, pageMetadata } from '@/components/PageShell'
import { PortalForgot } from '@/components/PortalForgot'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale } = await props.params
  const t = await getTranslations({ locale, namespace: 'portal.forgot' })
  const base = await pageMetadata('portal')(props)
  return { ...base, title: t('title'), alternates: undefined, robots: { index: false, follow: false } }
}

export default async function Page({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <PageShell pageKey="portal" params={params}>
      <PortalForgot />
    </PageShell>
  )
}
