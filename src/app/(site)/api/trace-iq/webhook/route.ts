import config from '@payload-config'
import { getPayload } from 'payload'
import { overLimit } from '@/lib/rate-limit-shared'
import { ingestReadings } from '@/lib/trace-service'
import { checkSignature, MAX_BODY_BYTES, SIGNATURE_HEADER, TIMESTAMP_HEADER, WebhookSchema } from '@/lib/trace-webhook'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const reply = (status: number, body?: Record<string, unknown>) =>
  body
    ? Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
    : new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  const secret = process.env.TRACE_IQ_WEBHOOK_SECRET
  // Never accept unsigned data: without a secret the endpoint is simply off.
  if (!secret) return reply(503, { error: 'not-configured' })
  const payload = await getPayload({ config })
  if (await overLimit(req, payload, 'tq', 120)) return reply(429, { error: 'too-many-requests' })
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return reply(413, { error: 'too-large' })

  const rawBody = await req.text()
  if (Buffer.byteLength(rawBody) > MAX_BODY_BYTES) return reply(413, { error: 'too-large' })

  // The signature is checked on the raw bytes before anything is parsed.
  const sig = checkSignature(
    secret,
    req.headers.get(TIMESTAMP_HEADER),
    req.headers.get(SIGNATURE_HEADER),
    rawBody,
    Date.now(),
  )
  if (!sig.ok) return reply(401, { error: sig.reason === 'stale' ? 'stale-timestamp' : 'invalid-signature' })

  let json: unknown
  try {
    json = JSON.parse(rawBody)
  } catch {
    return reply(400, { error: 'invalid-json' })
  }
  const parsed = WebhookSchema.safeParse(json)
  if (!parsed.success) {
    return reply(400, {
      error: 'invalid-payload',
      issues: parsed.error.issues.slice(0, 5).map((i) => ({ path: i.path.join('.'), message: i.message })),
    })
  }

  try {
    const result = await ingestReadings(payload, parsed.data)
    if (result.ok) return reply(204)
    if (result.reason === 'unknown-device') return reply(404, { error: 'unknown-device' })
    return reply(400, { error: 'reading-time-out-of-range', index: result.index })
  } catch {
    // The device (or Ecotact's server) should retry later.
    return reply(500, { error: 'server-error' })
  }
}
