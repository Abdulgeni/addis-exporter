import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('addisCoffeeProject')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <PageShell pageKey="addisCoffeeProject" params={params} />
}
