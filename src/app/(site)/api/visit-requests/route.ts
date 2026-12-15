import config from '@payload-config'
import { getPayload } from 'payload'
import { overEarlyLimit } from '@/lib/rate-limit'
import { emailKey, overLimit } from '@/lib/rate-limit-shared'
import { sessionUser } from '@/lib/session'
import { VisitRequestSchema } from '@/lib/visit-request'
import { submitVisitRequest } from '@/lib/visit-service'

export const dynamic = 'force-dynamic'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  if (overEarlyLimit(req.headers, 'vr', 5)) return json({ ok: false, error: 'tooMany' }, 429)
  if (Number(req.headers.get('content-length') ?? 0) > 20_000) return json({ ok: false, error: 'generic' }, 413)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return json({ ok: false, error: 'generic' }, 400)
  }
  const parsed = VisitRequestSchema.safeParse(raw)
  if (!parsed.success) {
    return json({ ok: false, error: 'generic', fields: parsed.error.issues.map((i) => i.path.join('.')) }, 422)
  }
  // A filled honeypot gets a normal-looking answer and nothing is stored.
  if (parsed.data.website) return json({ ok: true, ref: 'VR-0', icsPath: '', mailSent: false })

  try {
    const payload = await getPayload({ config })
    if (
      await overLimit(req, payload, 'vr', 5, {
        key: emailKey('vr-mail', parsed.data.email),
        limit: 3,
        windowMs: 3_600_000,
      })
    )
      return json({ ok: false, error: 'tooMany' }, 429)
    const me = await sessionUser(payload, req.headers)
    const result = await submitVisitRequest(payload, parsed.data, undefined, undefined, undefined, me?.id)
    return result.ok ? json(result) : json({ ok: false, error: result.error, detail: result.detail }, 422)
  } catch {
    return json({ ok: false, error: 'generic' }, 500)
  }
}
