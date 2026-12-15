import { randomBytes, timingSafeEqual } from 'node:crypto'
import type { Payload } from 'payload'
import { CONTACT } from './contact'
import { type Mail, type MailResult, sendMail as realSend } from './mail'
import { checkVisitDates, type DateProblem, SESSION_LABEL_EN } from './visit'
import { buildIcs, type IcsVisit } from './visit-ics'
import { composeDecisionEmail, composeVisitEmails, type VisitForMail, type VisitRequestInput } from './visit-request'

type Env = Record<string, string | undefined>
type Send = (m: Mail) => Promise<MailResult>

export type VisitSubmitResult =
  { ok: true; ref: string; icsPath: string; mailSent: boolean } | { ok: false; error: 'dates'; detail: DateProblem }

const siteUrl = (env: Env) => (env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')
export const icsPathFor = (id: number | string, token: string) => `/api/visit-requests/${id}/ics?t=${token}`
const word = (r: MailResult) => (r.sent ? 'sent' : `not sent (${r.reason})`)

/** Stored dates sit at noon UTC, which is the same calendar day in Addis Ababa and in every zone from UTC-9 to UTC+11. */
const atNoon = (day: string) => `${day}T12:00:00.000Z`

/**
 * Checks the dates, stores the request, then tries to send two emails. Saving never depends on mail: a mail
 * failure is recorded on the request, not shown to the guest as an error.
 */
export async function submitVisitRequest(
  payload: Payload,
  input: VisitRequestInput,
  send: Send = realSend,
  env: Env = process.env,
  now: Date = new Date(),
  requester?: number | null,
): Promise<VisitSubmitResult> {
  const problem = checkVisitDates(input.from, input.to, now)
  if (problem) return { ok: false, error: 'dates', detail: problem }

  const doc = await payload.create({
    collection: 'visit-requests',
    overrideAccess: true,
    data: {
      session: SESSION_LABEL_EN[input.session],
      from: atNoon(input.from),
      to: atNoon(input.to),
      slot: input.slot,
      groupSize: input.groupSize,
      name: input.name,
      email: input.email,
      notes: input.notes,
      locale: input.locale,
      timeZone: input.timeZone,
      consentAt: now.toISOString(),
      ...(requester ? { requester } : {}),
    },
  })
  const ref = `VR-${doc.id}`
  const token = (doc as { icsToken?: string }).icsToken ?? ''
  const icsPath = icsPathFor(doc.id, token)

  const { team, buyer } = composeVisitEmails(doc as unknown as VisitForMail, `${siteUrl(env)}${icsPath}`)
  const [teamRes, buyerRes] = await Promise.all([send({ ...team, to: env.MAIL_TO || CONTACT.email }), send(buyer)])
  await payload
    .update({
      collection: 'visit-requests',
      id: doc.id,
      data: { mailStatus: `team: ${word(teamRes)}; buyer: ${word(buyerRes)}` },
      overrideAccess: true,
    })
    .catch(() => null)
  return { ok: true, ref, icsPath, mailSent: buyerRes.sent }
}

/**
 * Sends the guest's answer after staff set a request to Approved or Declined, with the calendar file attached.
 * Never throws: the status change is already saved, and the result is recorded for staff.
 */
export async function sendDecision(
  doc: VisitForMail & IcsVisit & { icsToken?: string | null },
  decision: 'approved' | 'declined',
  send: Send = realSend,
  env: Env = process.env,
): Promise<string> {
  try {
    const url = `${siteUrl(env)}${icsPathFor(doc.id, doc.icsToken ?? '')}`
    const mail = composeDecisionEmail(doc, decision, url, buildIcs({ ...doc, status: decision }))
    const res = await send(mail)
    return `${decision}: ${word(res)}`
  } catch (e) {
    return `${decision}: not sent (${e instanceof Error ? e.message : 'failed'})`
  }
}

export const newToken = () => randomBytes(24).toString('hex')

/** Constant-time compare of the calendar link token. */
export function tokenMatches(given: string, stored: string | null | undefined): boolean {
  if (!stored || !/^[0-9a-f]{48}$/.test(given)) return false
  const a = Buffer.from(given)
  const b = Buffer.from(stored)
  return a.length === b.length && timingSafeEqual(a, b)
}
