import type * as SentryTypes from '@sentry/nextjs'
import { scrubEvent, sentryOptions } from '@/lib/sentry-scrub'

// Server-side error reporting. It does nothing unless SENTRY_DSN is set, so a site without a Sentry account runs the same.
let sentry: typeof SentryTypes | null = null

export async function register() {
  const dsn = process.env.SENTRY_DSN
  if (!dsn || process.env.NEXT_RUNTIME !== 'nodejs') return
  sentry = await import('@sentry/nextjs')
  sentry.init({
    dsn,
    ...sentryOptions(),
    beforeSend: (event) => scrubEvent(event as never) as never,
    beforeSendTransaction: (event) => scrubEvent(event as never) as never,
  })
}

// Next.js calls this for every error it did not handle, in pages, route handlers and server actions.
export async function onRequestError(...args: Parameters<typeof SentryTypes.captureRequestError>) {
  sentry?.captureRequestError(...args)
}
