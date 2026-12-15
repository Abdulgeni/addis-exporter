import { ContentPage } from '@/components/ContentPage'
import { pageMetadata } from '@/components/PageShell'
import { PHOTO } from '@/lib/media'

export const generateMetadata = pageMetadata('about')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <ContentPage pageKey="about" params={params} photos={[PHOTO.about, null]} />
}
