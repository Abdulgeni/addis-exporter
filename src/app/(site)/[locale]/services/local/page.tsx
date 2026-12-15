import { ContentPage } from '@/components/ContentPage'
import { pageMetadata } from '@/components/PageShell'
import { PHOTO } from '@/lib/media'

export const generateMetadata = pageMetadata('servicesLocal')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return <ContentPage pageKey="servicesLocal" params={params} photos={[PHOTO.mill, PHOTO.localQc, PHOTO.packaging]} />
}
