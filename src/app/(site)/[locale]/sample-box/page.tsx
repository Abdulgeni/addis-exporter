import config from '@payload-config'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getPayload } from 'payload'
import { SampleBoxForm } from '@/components/box/SampleBoxForm'
import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('sampleBox')
export const dynamic = 'force-dynamic'

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('box')
  // Courier terms are edited in the CMS (Site settings). Without a database the placeholder wording is shown.
  let dhl = t('dhlNote')
  try {
    const payload = await getPayload({ config })
    const s = (await payload.findGlobal({ slug: 'site-settings', locale: locale as 'en', fallbackLocale: 'en' })) as {
      dhlNote?: string | null
    }
    if (s.dhlNote) dhl = s.dhlNote
  } catch {}
  return (
    <PageShell pageKey="sampleBox" params={params}>
      <SampleBoxForm dhlNote={dhl} />
    </PageShell>
  )
}
