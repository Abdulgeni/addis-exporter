import { z } from '@/lib/zod'
import { LOCALES } from './constants'
import { CONTACT } from './contact'
import type { MailAttachment } from './mail'
import { oneLine } from './sample-request'
import {
  eatDayOf,
  formatEat,
  formatInZone,
  isKnownZone,
  isRealDay,
  MAX_GROUP,
  slotLabel,
  VISIT_HOURS,
  VISIT_SESSIONS,
} from './visit'

const clean = (max: number) => z.string().trim().max(max)
const day = z.string().refine(isRealDay, 'Use a real date.')

/** What the public visit form may send. Everything else is ignored. */
export const VisitRequestSchema = z.object({
  session: z.enum(VISIT_SESSIONS),
  from: day,
  to: day,
  slot: z
    .number()
    .int()
    .refine((h) => (VISIT_HOURS as readonly number[]).includes(h), 'Choose one of the listed start times.'),
  groupSize: z.number().int().min(1).max(MAX_GROUP),
  name: clean(120).min(2),
  email: z.email().max(200),
  notes: clean(1500).optional().default(''),
  consent: z.literal(true),
  locale: z.enum(LOCALES).default('en'),
  // The guest's own zone, only so staff can see it. Unknown names are dropped, not rejected.
  timeZone: clean(64)
    .optional()
    .default('')
    .transform((zone) => (zone && isKnownZone(zone) ? zone : '')),
  // A hidden field real people never fill. Bots often do.
  website: z.string().max(500).optional().default(''),
})
export type VisitRequestInput = z.infer<typeof VisitRequestSchema>

/** The shape the emails need; both a fresh request and a stored one fit it. */
export type VisitForMail = {
  id: number | string
  session: string
  from: string
  to: string
  slot?: number | null
  confirmedDate?: string | null
  groupSize: number
  name: string
  email: string
  notes?: string | null
  staffNote?: string | null
  timeZone?: string | null
}

const range = (v: VisitForMail) => {
  const a = eatDayOf(v.from)
  const b = eatDayOf(v.to)
  return a === b ? a : `${a} to ${b}`
}

const localLine = (v: VisitForMail, dayStr: string, hour: number) => {
  const zone = v.timeZone
  if (!zone || zone === 'Africa/Addis_Ababa') return null
  const local = formatInZone(dayStr, hour, zone)
  return local ? `Your time (${zone}): ${local}` : null
}

type Line = string | null | false
/** Joins lines; null or false drop out, and runs of blank lines collapse to one. */
const body = (lines: Line[]) =>
  lines
    .filter((l): l is string => typeof l === 'string')
    .filter((l, i, a) => l !== '' || a[i - 1] !== '')
    .join('\n')

const signature = [`Addis Exporter, ${CONTACT.address}`, `${CONTACT.email}  ${CONTACT.phone}`]

/** Emails sent when the request arrives: one to the team, one to the guest. */
export function composeVisitEmails(v: VisitForMail, icsUrl: string) {
  const ref = `VR-${v.id}`
  const hour = v.slot ?? 9
  const first = eatDayOf(v.from)
  const team = {
    to: '',
    subject: oneLine(`Visit request ${ref}: ${v.name}, ${v.groupSize} guest${v.groupSize === 1 ? '' : 's'}`),
    replyTo: v.email,
    text: body([
      `New visit request ${ref}`,
      '',
      `Session: ${v.session}`,
      `Name: ${oneLine(v.name)}`,
      `Email: ${v.email}`,
      `Group size: ${v.groupSize}`,
      `Dates asked for: ${range(v)}`,
      `Preferred start: ${slotLabel(hour)} EAT (Addis Ababa time)`,
      v.timeZone ? `Guest's time zone: ${v.timeZone}` : null,
      '',
      'Notes:',
      v.notes || '-',
      '',
      'To answer: open /admin, Visit requests. Set the confirmed date and, if needed, the start hour, then change',
      'Status to Approved (or Declined). The guest is emailed automatically, with a calendar file.',
    ]),
  }
  const buyer = {
    to: v.email,
    subject: oneLine(`Your visit request ${ref} to Addis Exporter`),
    replyTo: CONTACT.email,
    text: body([
      `Dear ${oneLine(v.name)},`,
      '',
      `Thank you. We received your visit request ${ref} (${v.session}).`,
      `Dates asked for: ${range(v)}. Preferred start: ${slotLabel(hour)} EAT (Addis Ababa time, UTC+3).`,
      localLine(v, first, hour),
      '',
      'This is a request, not a booking. The team will write to you to confirm a date, or to suggest another.',
      `A tentative calendar hold: ${icsUrl}`,
      '',
      ...signature,
    ]),
  }
  return { team, buyer }
}

/** The email the guest gets when staff approve or decline. The calendar file is attached. */
export function composeDecisionEmail(v: VisitForMail, decision: 'approved' | 'declined', icsUrl: string, ics: string) {
  const ref = `VR-${v.id}`
  const attachments: MailAttachment[] = [
    {
      filename: `addis-exporter-visit-${ref}.ics`,
      content: Buffer.from(ics, 'utf-8').toString('base64'),
    },
  ]
  if (decision === 'approved') {
    const d = eatDayOf((v.confirmedDate as string) ?? v.from)
    const hour = v.slot ?? 9
    return {
      to: v.email,
      subject: oneLine(`Your visit ${ref} is confirmed: ${formatEat(d, hour)}`),
      replyTo: CONTACT.email,
      attachments,
      text: body([
        `Dear ${oneLine(v.name)},`,
        '',
        `Good news: your visit ${ref} (${v.session}) is confirmed.`,
        `When: ${formatEat(d, hour)} (Addis Ababa time, UTC+3)`,
        localLine(v, d, hour),
        `Where: ${CONTACT.address}. [PLACEHOLDER \u2014 client to supply the visit address and directions]`,
        `Group size: ${v.groupSize}`,
        '',
        v.staffNote ? `Note from the team: ${v.staffNote}` : null,
        '',
        `The calendar file is attached. You can also open it here: ${icsUrl}`,
        '',
        ...signature,
      ]),
    }
  }
  return {
    to: v.email,
    subject: oneLine(`About your visit request ${ref}`),
    replyTo: CONTACT.email,
    attachments,
    text: body([
      `Dear ${oneLine(v.name)},`,
      '',
      `Thank you for your interest. We cannot arrange visit ${ref} (${v.session}) for the dates you asked for.`,
      '',
      v.staffNote ? `Note from the team: ${v.staffNote}` : null,
      '',
      'You are welcome to send a new request for other dates, or to write to us directly.',
      'The attached calendar file cancels the tentative hold in your calendar.',
      '',
      ...signature,
    ]),
  }
}
