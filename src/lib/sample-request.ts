import { z } from '@/lib/zod'
import { LOCALES, PRODUCER_SET_PRICE, SAMPLE_CAP } from './constants'
import { CONTACT } from './contact'
import type { PublicLot } from './offer'

const clean = (max: number) => z.string().trim().max(max)

/** What the public sample-box form may send. Everything else is ignored. */
export const SampleRequestSchema = z.object({
  name: clean(120).min(2),
  company: clean(120).optional().default(''),
  email: z.email().max(200),
  country: clean(80).min(2),
  shippingAddress: clean(500).min(5),
  message: clean(1500).optional().default(''),
  consent: z.literal(true),
  locale: z.enum(LOCALES).default('en'),
  lots: z
    .array(z.string().regex(/^[A-Za-z0-9-]{3,40}$/))
    .min(1)
    .max(SAMPLE_CAP)
    .refine((a) => new Set(a).size === a.length, 'Each lot can appear once.'),
  // A hidden field real people never fill. Bots often do.
  website: z.string().max(500).optional().default(''),
})
export type SampleRequestInput = z.infer<typeof SampleRequestSchema>

/** Header injection guard: a subject or name can never carry a line break. */
export const oneLine = (s: string) => s.replace(/[\r\n\u2028\u2029]+/g, ' ').trim()

export function composeEmails(input: SampleRequestInput, lots: PublicLot[], ref: string, notice: string) {
  const lines = lots.map(
    (l) =>
      `- ${l.lotId}  ${l.name} (${l.process}${l.score ? `, ${l.score}` : ''})${l.illustrative ? '  [illustrative]' : ''}`,
  )
  const priceNote = lots.some((l) => l.isTokuma) ? `Tokuma lots: ${PRODUCER_SET_PRICE}.` : 'Prices on request.'
  const team = {
    to: '',
    subject: oneLine(`Sample request ${ref}: ${input.name}, ${input.country}`),
    replyTo: input.email,
    text: [
      `New sample request ${ref}`,
      '',
      `Name: ${oneLine(input.name)}`,
      `Company: ${oneLine(input.company) || '-'}`,
      `Email: ${input.email}`,
      `Country: ${oneLine(input.country)}`,
      `Language: ${input.locale}`,
      '',
      'Ship to:',
      input.shippingAddress,
      '',
      `Lots (${lots.length} of ${SAMPLE_CAP}):`,
      ...lines,
      priceNote,
      '',
      'Message:',
      input.message || '-',
      '',
      'Review and approve this request in /admin (Sample requests).',
    ].join('\n'),
  }
  const buyer = {
    to: input.email,
    subject: oneLine(`Your sample request ${ref} to Addis Exporter`),
    replyTo: CONTACT.email,
    text: [
      `Dear ${oneLine(input.name)},`,
      '',
      `Thank you. We received your sample request ${ref} for:`,
      ...lines,
      '',
      'The team reviews each request and will write to you about courier terms and timing.',
      notice,
      '',
      `Addis Exporter, ${CONTACT.address}`,
      `${CONTACT.email}  ${CONTACT.phone}`,
    ].join('\n'),
  }
  return { team, buyer }
}
