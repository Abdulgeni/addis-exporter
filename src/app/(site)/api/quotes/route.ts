import config from '@payload-config'
import { getPayload } from 'payload'
import { fieldsFromForm, QuoteFieldsSchema } from '@/lib/quote-request'
import { type QuoteUpload, submitQuoteRequest } from '@/lib/quote-service'
import { overEarlyLimit } from '@/lib/rate-limit'
import { emailKey, overLimit } from '@/lib/rate-limit-shared'
import { sessionUser } from '@/lib/session'
import { cleanUpload, MAX_FILE_BYTES, MAX_FILES, MAX_TOTAL_BYTES } from '@/lib/upload-check'

export const dynamic = 'force-dynamic'

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const FIELDS = ['preview', 'logo', 'attachment'] as const

export async function POST(req: Request) {
  if (overEarlyLimit(req.headers, 'q', 5)) return json({ ok: false, error: 'tooMany' }, 429)
  // Text fields are small; the rest of the allowance is for pictures.
  if (Number(req.headers.get('content-length') ?? 0) > MAX_TOTAL_BYTES + 100_000) {
    return json({ ok: false, error: 'file', detail: 'The files are too large to send together (4 MB in total).' }, 413)
  }

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return json({ ok: false, error: 'generic' }, 400)
  }

  const picked: { field: QuoteUpload['kind']; file: File }[] = []
  for (const field of FIELDS) {
    for (const v of form.getAll(field)) if (typeof v !== 'string' && v.size > 0) picked.push({ field, file: v })
  }
  const total = picked.reduce((n, p) => n + p.file.size, 0)
  if (picked.length > MAX_FILES)
    return json({ ok: false, error: 'file', detail: `At most ${MAX_FILES} pictures.` }, 422)
  if (picked.some((p) => p.file.size > MAX_FILE_BYTES) || total > MAX_TOTAL_BYTES) {
    return json({ ok: false, error: 'file', detail: 'The files are too large (3 MB each, 4 MB in total).' }, 422)
  }

  const parsed = QuoteFieldsSchema.safeParse(fieldsFromForm(form))
  if (!parsed.success) {
    return json({ ok: false, error: 'generic', fields: parsed.error.issues.map((i) => i.path.join('.')) }, 422)
  }
  // A filled honeypot gets a normal-looking answer and nothing is stored.
  if (parsed.data.website) return json({ ok: true, ref: 'QR-0', mailSent: false, files: 0 })

  const uploads: QuoteUpload[] = []
  for (const p of picked) {
    const cleaned = await cleanUpload(Buffer.from(await p.file.arrayBuffer()))
    if (!cleaned.ok) return json({ ok: false, error: 'file', field: p.field, detail: cleaned.reason }, 422)
    uploads.push({ kind: p.field, originalName: p.file.name, file: cleaned.file })
  }

  try {
    const payload = await getPayload({ config })
    if (
      await overLimit(req, payload, 'q', 5, {
        key: emailKey('q-mail', parsed.data.email),
        limit: 3,
        windowMs: 3_600_000,
      })
    )
      return json({ ok: false, error: 'tooMany' }, 429)
    const me = await sessionUser(payload, req.headers)
    return json(await submitQuoteRequest(payload, parsed.data, uploads, undefined, undefined, undefined, me?.id))
  } catch {
    return json({ ok: false, error: 'generic' }, 500)
  }
}
