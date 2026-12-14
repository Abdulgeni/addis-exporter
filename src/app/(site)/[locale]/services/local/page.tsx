import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('servicesLocal')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <PageShell pageKey="servicesLocal" params={params} />
}
