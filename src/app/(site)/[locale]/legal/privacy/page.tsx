import { LegalDoc } from '@/components/LegalDoc'
import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('privacy')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return (
    <PageShell pageKey="privacy" params={params}>
      <LegalDoc doc="privacy" />
    </PageShell>
  )
}
