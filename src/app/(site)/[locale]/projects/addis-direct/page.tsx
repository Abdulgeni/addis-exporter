import { getTranslations } from 'next-intl/server'
import { ContentPage } from '@/components/ContentPage'
import { pageMetadata } from '@/components/PageShell'
import { PHOTO } from '@/lib/media'

export const generateMetadata = pageMetadata('addisDirect')

const STORY = 'https://addisexporter.com/empowering-farmers-through-direct-trade-the-story-of-tokuma-coffee-farmers/'

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const t = await getTranslations({ locale })
  return (
    <ContentPage
      pageKey="addisDirect"
      params={params}
      photos={[PHOTO.direct, null]}
      externalLink={{ href: STORY, label: t('content.addisDirect.storyLabel') }}
    />
  )
}
