import config from '@payload-config'
import { getPayload } from 'payload'
import { overEarlyLimit } from '@/lib/rate-limit'
import { emailKey, overLimit } from '@/lib/rate-limit-shared'
import { SampleRequestSchema } from '@/lib/sample-request'
import { submitSampleRequest } from '@/lib/sample-request-service'
import { sessionUser } from '@/lib/session'

export const dynamic = 'force-dynamic'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  if (overEarlyLimit(req.headers, 'sr', 5)) return json({ ok: false, error: 'tooMany' }, 429)
  if (Number(req.headers.get('content-length') ?? 0) > 20_000) return json({ ok: false, error: 'generic' }, 413)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return json({ ok: false, error: 'generic' }, 400)
  }
  const parsed = SampleRequestSchema.safeParse(raw)
  if (!parsed.success) {
    return json({ ok: false, error: 'generic', fields: parsed.error.issues.map((i) => i.path.join('.')) }, 422)
  }
  // A filled honeypot gets a normal-looking answer and nothing is stored.
  if (parsed.data.website) return json({ ok: true, ref: 'SR-0', mailSent: false })

  try {
    const payload = await getPayload({ config })
    // Per address as well as per visitor, so the confirmation email cannot be used to flood one person's inbox.
    if (
      await overLimit(req, payload, 'sr', 5, {
        key: emailKey('sr-mail', parsed.data.email),
        limit: 3,
        windowMs: 3_600_000,
      })
    )
      return json({ ok: false, error: 'tooMany' }, 429)
    const me = await sessionUser(payload, req.headers)
    const result = await submitSampleRequest(payload, parsed.data, undefined, undefined, me?.id)
    return result.ok ? json(result) : json({ ok: false, error: result.error }, 422)
  } catch {
    return json({ ok: false, error: 'generic' }, 500)
  }
}
