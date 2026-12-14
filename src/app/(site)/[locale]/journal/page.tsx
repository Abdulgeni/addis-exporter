import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('journal')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <PageShell pageKey="journal" params={params} />
}
