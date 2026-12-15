import { BagDesigner } from '@/components/BagDesigner'
import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('juteBag')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return (
    <PageShell pageKey="juteBag" params={params}>
      <BagDesigner />
    </PageShell>
  )
}
