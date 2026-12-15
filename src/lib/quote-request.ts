import { z } from '@/lib/zod'
import { type BagDesign, BagDesignSchema, describeDesign } from './bag'
import { LOCALES, QUOTE_TYPES } from './constants'
import { CONTACT } from './contact'
import type { MailAttachment } from './mail'
import { oneLine } from './sample-request'

const clean = (max: number) => z.string().trim().max(max)

/** What the public quote forms may send as text fields. Pictures travel separately, as files. */
export const QuoteFieldsSchema = z.object({
  type: z.enum(QUOTE_TYPES),
  name: clean(120).min(2),
  company: clean(120).optional().default(''),
  email: z.email().max(200),
  spec: clean(3000).min(10),
  consent: z.literal(true),
  locale: z.enum(LOCALES).default('en'),
  design: BagDesignSchema.optional(),
  // A hidden field real people never fill. Bots often do.
  website: z.string().max(500).optional().default(''),
})
export type QuoteFields = z.infer<typeof QuoteFieldsSchema>

export const QUOTE_LABEL_EN: Record<(typeof QUOTE_TYPES)[number], string> = {
  bag: 'Printed jute bags',
  ecotact: 'Ecotact packaging',
  'trace-iq-unit': 'Trace IQ unit',
  milling: 'Milling',
  storage: 'Storage',
  qc: 'Quality control',
  'ppwr-docs': 'EU packaging documents (PPWR)',
}

/**
 * Turns the multipart form into plain values for the schema. Anything missing stays undefined; the design arrives as
 * JSON text and a design that is not valid JSON is passed on as a value the schema will refuse.
 */
export function fieldsFromForm(form: FormData): Record<string, unknown> {
  const text = (k: string) => {
    const v = form.get(k)
    return typeof v === 'string' ? v : undefined
  }
  let design: unknown
  const raw = text('design')
  if (raw) {
    try {
      design = JSON.parse(raw)
    } catch {
      design = 'invalid'
    }
  }
  return {
    type: text('type'),
    name: text('name'),
    company: text('company'),
    email: text('email'),
    spec: text('spec'),
    consent: text('consent') === 'true',
    locale: text('locale'),
    website: text('website'),
    ...(design === undefined ? {} : { design }),
  }
}

export type StoredFileInfo = { kind: string; name: string; bytes: number; width: number; height: number }

type Mailable = { to: string; subject: string; text: string; replyTo?: string; attachments?: MailAttachment[] }

export function composeQuoteEmails(
  input: QuoteFields,
  ref: string,
  files: StoredFileInfo[],
  attachments: MailAttachment[],
) {
  const label = QUOTE_LABEL_EN[input.type]
  const fileLines = files.map(
    (f) => `- ${f.kind}: ${f.name} (${f.width}x${f.height}, ${Math.round(f.bytes / 1024)} KB)`,
  )
  const design: BagDesign | undefined = input.design
  const team: Mailable = {
    to: '',
    subject: oneLine(`Quote request ${ref} (${label}): ${input.name}`),
    replyTo: input.email,
    attachments,
    text: [
      `New quote request ${ref}`,
      '',
      `Type: ${label}`,
      `Name: ${oneLine(input.name)}`,
      `Company: ${oneLine(input.company) || '-'}`,
      `Email: ${input.email}`,
      `Language: ${input.locale}`,
      '',
      'Request:',
      input.spec,
      ...(design ? ['', 'Bag design:', ...describeDesign(design)] : []),
      ...(files.length ? ['', `Pictures (${files.length}, re-encoded by the site; also attached):`, ...fileLines] : []),
      '',
      'Answer by replying to this email. Track it in /admin (Quote requests).',
    ].join('\n'),
  }
  const buyer: Mailable = {
    to: input.email,
    subject: oneLine(`Your quote request ${ref} to Addis Exporter`),
    replyTo: CONTACT.email,
    text: [
      `Dear ${oneLine(input.name)},`,
      '',
      `Thank you. We received your quote request ${ref} (${label}).`,
      'The team will study it and reply by email with a quote or questions. This is not an order.',
      '',
      `Addis Exporter, ${CONTACT.address}`,
      `${CONTACT.email}  ${CONTACT.phone}`,
    ].join('\n'),
  }
  return { team, buyer }
}
