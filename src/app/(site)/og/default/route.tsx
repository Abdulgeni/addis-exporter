import { ogResponse } from '@/lib/og'

export const dynamic = 'force-static'

export async function GET() {
  return ogResponse({
    kicker: 'Specialty coffee since 1972',
    title: 'Addis Exporter',
    subtitle: 'Addis Ababa, Ethiopia',
  })
}
