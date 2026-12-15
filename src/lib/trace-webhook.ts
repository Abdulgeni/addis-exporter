import { createHmac, timingSafeEqual } from 'node:crypto'
import { z } from '@/lib/zod'

// Provisional contract for Ecotact's Trace IQ feed. The shape is ours until Ecotact confirms theirs
// (docs/TRACE-IQ-WEBHOOK.md). What is fixed: nothing is stored unless the signature is valid.

export const MAX_BODY_BYTES = 256_000
export const MAX_READINGS = 500
/** A request signed longer ago than this (or this far ahead) is refused, so a captured request cannot be replayed later. */
export const MAX_CLOCK_SKEW_S = 300
/** Readings older than this, or more than a few minutes ahead, are refused as a mistake in the device clock. */
export const MAX_AGE_DAYS = 120
export const MAX_FUTURE_MS = 10 * 60_000

export const SIGNATURE_HEADER = 'x-traceiq-signature'
export const TIMESTAMP_HEADER = 'x-traceiq-timestamp'

const finite = z.number().finite()

export const ReadingSchema = z
  .object({
    at: z.iso.datetime({ offset: true }),
    temperatureC: finite.min(-40).max(80).optional(),
    humidityRH: finite.min(0).max(100).optional(),
    lat: finite.min(-90).max(90).optional(),
    lng: finite.min(-180).max(180).optional(),
  })
  .strict()
  .refine(
    (r) => r.temperatureC !== undefined || r.humidityRH !== undefined || (r.lat !== undefined && r.lng !== undefined),
    {
      message: 'A reading needs a temperature, a humidity, or a position.',
    },
  )
  .refine((r) => (r.lat === undefined) === (r.lng === undefined), { message: 'lat and lng go together.' })

export const WebhookSchema = z
  .object({
    deviceId: z
      .string()
      .min(1)
      .max(64)
      .regex(/^[A-Za-z0-9._-]+$/),
    readings: z.array(ReadingSchema).min(1).max(MAX_READINGS),
  })
  .strict()
export type WebhookPayload = z.infer<typeof WebhookSchema>

/** The string that is signed: the timestamp, a dot, then the raw request body exactly as sent. */
export const signedText = (timestamp: string, rawBody: string) => `${timestamp}.${rawBody}`

export function sign(secret: string, timestamp: string, rawBody: string): string {
  return `sha256=${createHmac('sha256', secret).update(signedText(timestamp, rawBody)).digest('hex')}`
}

export type SignatureCheck = { ok: true } | { ok: false; reason: 'missing' | 'stale' | 'mismatch' }

/** Constant-time check of the signature, and of the timestamp against `nowMs`. */
export function checkSignature(
  secret: string,
  timestamp: string | null,
  signature: string | null,
  rawBody: string,
  nowMs: number,
): SignatureCheck {
  if (!timestamp || !signature) return { ok: false, reason: 'missing' }
  if (!/^\d{9,12}$/.test(timestamp)) return { ok: false, reason: 'mismatch' }
  const expected = Buffer.from(sign(secret, timestamp, rawBody))
  const given = Buffer.from(signature.trim())
  // The signature is checked before the age, so a wrong signature never reveals whether the timestamp was acceptable.
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { ok: false, reason: 'mismatch' }
  if (Math.abs(nowMs / 1000 - Number(timestamp)) > MAX_CLOCK_SKEW_S) return { ok: false, reason: 'stale' }
  return { ok: true }
}

/** Index of the first reading whose time is outside the accepted window, or -1. */
export function firstOutOfRange(readings: WebhookPayload['readings'], nowMs: number): number {
  const oldest = nowMs - MAX_AGE_DAYS * 86_400_000
  const newest = nowMs + MAX_FUTURE_MS
  return readings.findIndex((r) => {
    const t = Date.parse(r.at)
    return !(t >= oldest && t <= newest)
  })
}
