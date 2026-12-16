import { ContentPage } from '@/components/ContentPage'
import { pageMetadata } from '@/components/PageShell'
import { PHOTO } from '@/lib/media'

export const generateMetadata = pageMetadata('addisDirect')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <ContentPage pageKey="addisDirect" params={params} photos={[PHOTO.direct, null]} />
}
