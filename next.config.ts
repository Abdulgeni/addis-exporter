import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'
import { LEGACY_REDIRECTS } from './src/lib/redirects'
import { securityHeaders } from './src/lib/security-headers'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

const nextConfig: NextConfig = {
  // Next only swaps in a NEXT_PUBLIC_ variable that exists. Giving this one an empty default makes "no DSN" a known
  // constant at build time, so the bundler removes the Sentry code instead of shipping it as a chunk nobody loads.
  env: { NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN ?? '' },
  reactStrictMode: true,
  // One 404 page for the whole app: the site and the admin each have their own root layout, and the language layout
  // cannot draw its own 404 (see src/app/global-not-found.tsx).
  experimental: { globalNotFound: true },
  poweredByHeader: false,
  images: { formats: ['image/avif', 'image/webp'] },
  async redirects() {
    return LEGACY_REDIRECTS.map((r) => ({ source: r.from, destination: r.to, permanent: true }))
  },
  async headers() {
    // Next.js applies the last matching rule when two set the same header, so the admin rule comes second.
    return [
      { source: '/:path*', headers: securityHeaders() },
      { source: '/admin/:path*', headers: securityHeaders(process.env, 'admin') },
    ]
  },
}

export default withPayload(withNextIntl(nextConfig), { devBundleServerPackages: false })
