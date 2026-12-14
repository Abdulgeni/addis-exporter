import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('about')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <PageShell pageKey="about" params={params} />
}
