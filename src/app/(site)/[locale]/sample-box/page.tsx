import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('sampleBox')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <PageShell pageKey="sampleBox" params={params} />
}
