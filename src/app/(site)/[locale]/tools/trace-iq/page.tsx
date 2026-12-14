import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('traceIq')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <PageShell pageKey="traceIq" params={params} />
}
