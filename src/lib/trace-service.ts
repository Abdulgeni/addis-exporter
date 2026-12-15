import type { Payload } from 'payload'
import { firstOutOfRange, type WebhookPayload } from './trace-webhook'

export type IngestResult =
  | { ok: true; stored: number; skipped: number }
  | { ok: false; reason: 'unknown-device' }
  | { ok: false; reason: 'time-range'; index: number }

// Payload turns a unique-index violation into a ValidationError ("Value must be unique"); a raw Postgres error would be
// code 23505. Look for either, down the chain of causes.
function isUniqueViolation(e: unknown): boolean {
  type Err = { code?: unknown; message?: unknown; cause?: unknown; data?: { errors?: { message?: unknown }[] } }
  for (let err = e as Err | undefined, depth = 0; err && depth < 6; depth++) {
    if (err.code === '23505') return true
    if (typeof err.message === 'string' && /duplicate key|unique constraint/i.test(err.message)) return true
    if (err.data?.errors?.some((x) => typeof x.message === 'string' && /must be unique/i.test(x.message))) return true
    err = err.cause as Err | undefined
  }
  return false
}

/**
 * Stores a device's readings for its shipment. Safe to send twice: a reading already stored for the same device
 * and time is skipped (and a unique index in the database settles two requests that race).
 */
export async function ingestReadings(
  payload: Payload,
  data: WebhookPayload,
  now: Date = new Date(),
): Promise<IngestResult> {
  const found = await payload.find({
    collection: 'shipments',
    where: { deviceId: { equals: data.deviceId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const shipment = found.docs[0]
  if (!shipment) return { ok: false, reason: 'unknown-device' }

  const bad = firstOutOfRange(data.readings, now.getTime())
  if (bad >= 0) return { ok: false, reason: 'time-range', index: bad }

  // One entry per moment: the last one sent wins inside a single request.
  const byTime = new Map<number, WebhookPayload['readings'][number]>()
  for (const r of data.readings) byTime.set(Date.parse(r.at), r)
  const times = [...byTime.keys()]

  const existing = await payload.find({
    collection: 'readings',
    where: {
      and: [
        { shipment: { equals: shipment.id } },
        { at: { greater_than_equal: new Date(Math.min(...times)).toISOString() } },
        { at: { less_than_equal: new Date(Math.max(...times)).toISOString() } },
      ],
    },
    limit: 1000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const have = new Set(existing.docs.map((d) => Date.parse(d.at as string)))

  let stored = 0
  let skipped = data.readings.length - byTime.size
  for (const [t, r] of [...byTime.entries()].sort((a, b) => a[0] - b[0])) {
    if (have.has(t)) {
      skipped++
      continue
    }
    try {
      await payload.create({
        collection: 'readings',
        data: {
          shipment: shipment.id,
          at: new Date(t).toISOString(),
          temperatureC: r.temperatureC,
          humidityRH: r.humidityRH,
          lat: r.lat,
          lng: r.lng,
        },
        overrideAccess: true,
      })
      stored++
    } catch (e) {
      if (!isUniqueViolation(e)) throw e
      skipped++
    }
  }

  // The first reading of a planned shipment means it has left.
  if (stored > 0 && shipment.status === 'planned') {
    await payload.update({
      collection: 'shipments',
      id: shipment.id,
      data: { status: 'in-transit' },
      overrideAccess: true,
    })
  }
  return { ok: true, stored, skipped }
}
