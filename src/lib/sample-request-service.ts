import type { Payload } from 'payload'
import { CONTACT } from './contact'
import { getLotsByLotIds } from './lots'
import { type Mail, type MailResult, sendMail as realSend } from './mail'
import { composeEmails, type SampleRequestInput } from './sample-request'
import { checkSampleBox, type LotForSample } from './sample-rules'

export type SubmitResult = { ok: true; ref: string; mailSent: boolean } | { ok: false; error: 'box'; detail: string }

/**
 * Validates the box against the real lots, stores the request, then tries to send two emails.
 * Saving comes first and never depends on mail: a mail failure is recorded on the request, not shown as an error.
 */
export async function submitSampleRequest(
  payload: Payload,
  input: SampleRequestInput,
  send: (m: Mail) => Promise<MailResult> = realSend,
  env: Record<string, string | undefined> = process.env,
  requester?: number | null,
): Promise<SubmitResult> {
  const found = await payload.find({
    collection: 'lots',
    where: { lotId: { in: input.lots } },
    limit: input.lots.length,
    depth: 0,
    overrideAccess: true,
  })
  const byLotId = new Map(found.docs.map((l) => [l.lotId as string, l]))
  const ordered = input.lots.map((id) => byLotId.get(id))
  if (ordered.some((l) => !l)) return { ok: false, error: 'box', detail: 'Unknown lot.' }
  const items = ordered.map((l) => ({ lot: l?.id as number, quantity: 1 }))
  const check = checkSampleBox(items, new Map(found.docs.map((l) => [String(l.id), l as unknown as LotForSample])))
  if (check) return { ok: false, error: 'box', detail: check }

  const doc = await payload.create({
    collection: 'sample-requests',
    overrideAccess: true,
    data: {
      name: input.name,
      company: input.company,
      email: input.email,
      country: input.country,
      shippingAddress: input.shippingAddress,
      message: input.message,
      locale: input.locale,
      consentAt: new Date().toISOString(),
      items,
      ...(requester ? { requester } : {}),
    },
  })
  const ref = `SR-${doc.id}`

  const lots = await getLotsByLotIds('en', input.lots)
  const settings = (await payload
    .findGlobal({ slug: 'site-settings', locale: 'en', overrideAccess: true })
    .catch(() => null)) as { dhlNote?: string } | null
  const { team, buyer } = composeEmails(input, lots, ref, settings?.dhlNote ?? '')
  const [teamRes, buyerRes] = await Promise.all([send({ ...team, to: env.MAIL_TO || CONTACT.email }), send(buyer)])
  const word = (r: MailResult) => (r.sent ? 'sent' : `not sent (${r.reason})`)
  await payload
    .update({
      collection: 'sample-requests',
      id: doc.id,
      data: { mailStatus: `team: ${word(teamRes)}; buyer: ${word(buyerRes)}` },
      overrideAccess: true,
    })
    .catch(() => null)
  return { ok: true, ref, mailSent: buyerRes.sent }
}
