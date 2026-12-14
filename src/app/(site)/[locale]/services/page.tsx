import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('services')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <PageShell pageKey="services" params={params} />
}
