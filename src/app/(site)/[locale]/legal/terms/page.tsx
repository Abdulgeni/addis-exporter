import { LegalDoc } from '@/components/LegalDoc'
import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('terms')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return (
    <PageShell pageKey="terms" params={params}>
      <LegalDoc doc="terms" />
    </PageShell>
  )
}
