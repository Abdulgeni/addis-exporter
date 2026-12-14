import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('coffee')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <PageShell pageKey="coffee" params={params} />
}
