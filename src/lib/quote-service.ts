import type { Payload } from 'payload'
import { CONTACT } from './contact'
import { type Mail, type MailResult, sendMail as realSend } from './mail'
import { composeQuoteEmails, type QuoteFields, type StoredFileInfo } from './quote-request'
import type { Cleaned } from './upload-check'

type Env = Record<string, string | undefined>
type Send = (m: Mail) => Promise<MailResult>

export type QuoteUpload = { kind: 'preview' | 'logo' | 'attachment'; originalName: string; file: Cleaned }
export type QuoteResult = { ok: true; ref: string; mailSent: boolean; files: number }

const word = (r: MailResult) => (r.sent ? 'sent' : `not sent (${r.reason})`)

/** A file name that is safe to show and store: letters, digits, dot, dash and underscore only. */
export const safeName = (name: string) =>
  (name.split(/[\\/]/).pop() ?? '')
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^[.-]+/, '')
    .slice(0, 60) || 'upload'

/**
 * Stores the cleaned pictures, then the request that points at them, then tries to send two emails. Saving never
 * depends on mail. If the request itself cannot be saved, the pictures stored for it are removed again.
 */
export async function submitQuoteRequest(
  payload: Payload,
  input: QuoteFields,
  uploads: QuoteUpload[],
  send: Send = realSend,
  env: Env = process.env,
  now: Date = new Date(),
  requester?: number | null,
): Promise<QuoteResult> {
  const stamp = now.getTime().toString(36)
  const ids: number[] = []
  const infos: StoredFileInfo[] = []
  try {
    for (const [i, u] of uploads.entries()) {
      const name = `${u.kind}-${stamp}-${i + 1}.${u.file.ext}`
      const doc = await payload.create({
        collection: 'quote-files',
        overrideAccess: true,
        data: { kind: u.kind, originalName: safeName(u.originalName) },
        file: { data: u.file.data, mimetype: u.file.mime, name, size: u.file.data.length },
      })
      ids.push(doc.id as number)
      infos.push({ kind: u.kind, name, bytes: u.file.data.length, width: u.file.width, height: u.file.height })
    }
    const doc = await payload.create({
      collection: 'quote-requests',
      overrideAccess: true,
      data: {
        type: input.type,
        name: input.name,
        company: input.company,
        email: input.email,
        spec: input.spec,
        ...(input.design ? { design: input.design } : {}),
        files: ids,
        locale: input.locale,
        consentAt: now.toISOString(),
        ...(requester ? { requester } : {}),
      },
    })
    const ref = `QR-${doc.id}`
    const attachments = uploads.map((u, i) => ({ filename: infos[i].name, content: u.file.data.toString('base64') }))
    const { team, buyer } = composeQuoteEmails(input, ref, infos, attachments)
    const [teamRes, buyerRes] = await Promise.all([send({ ...team, to: env.MAIL_TO || CONTACT.email }), send(buyer)])
    await payload
      .update({
        collection: 'quote-requests',
        id: doc.id,
        data: { mailStatus: `team: ${word(teamRes)}; buyer: ${word(buyerRes)}` },
        overrideAccess: true,
      })
      .catch(() => null)
    return { ok: true, ref, mailSent: buyerRes.sent, files: ids.length }
  } catch (e) {
    for (const id of ids)
      await payload.delete({ collection: 'quote-files', id, overrideAccess: true }).catch(() => null)
    throw e
  }
}
