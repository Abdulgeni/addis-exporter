import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('addisDirect')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <PageShell pageKey="addisDirect" params={params} />
}
