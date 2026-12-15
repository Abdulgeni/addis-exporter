import { scrubEvent, sentryOptions } from '@/lib/sentry-scrub'

// Browser-side error reporting. With no NEXT_PUBLIC_SENTRY_DSN at build time this whole block is removed, so visitors
// download none of the Sentry code. With one, the code loads after the page is ready and never blocks it.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN
if (dsn) {
  import('@sentry/nextjs').then((Sentry) => {
    Sentry.init({
      dsn,
      ...sentryOptions({
        NODE_ENV: process.env.NODE_ENV,
        SENTRY_ENVIRONMENT: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT,
      }),
      beforeSend: (event) => scrubEvent(event as never) as never,
      beforeSendTransaction: (event) => scrubEvent(event as never) as never,
    })
  })
}
