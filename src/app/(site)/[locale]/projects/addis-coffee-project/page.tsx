import { ContentPage } from '@/components/ContentPage'
import { pageMetadata } from '@/components/PageShell'
import { PHOTO } from '@/lib/media'

export const generateMetadata = pageMetadata('addisCoffeeProject')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <ContentPage pageKey="addisCoffeeProject" params={params} photos={[PHOTO.beds, null]} />
}
