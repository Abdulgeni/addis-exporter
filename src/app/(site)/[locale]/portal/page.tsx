import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('portal')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <PageShell pageKey="portal" params={params} />
}
