import { PageShell, pageMetadata } from '@/components/PageShell'

export const generateMetadata = pageMetadata('contact')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <PageShell pageKey="contact" params={params} />
}
