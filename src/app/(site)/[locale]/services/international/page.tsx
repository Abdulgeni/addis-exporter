import { ContentPage } from '@/components/ContentPage'
import { pageMetadata } from '@/components/PageShell'
import { PHOTO } from '@/lib/media'

export const generateMetadata = pageMetadata('servicesInternational')

export default function Page({ params }: { params: Promise<{ locale: string }> }) {
  return (
    <ContentPage
      pageKey="servicesInternational"
      params={params}
      photos={[PHOTO.sourcing, PHOTO.intlQc, PHOTO.visits, null]}
    />
  )
}
