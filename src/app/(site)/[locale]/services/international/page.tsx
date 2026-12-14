import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('servicesInternational')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <PageShell pageKey="servicesInternational" params={params} />
}
