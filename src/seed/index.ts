import path from 'node:path'
import type { Payload } from 'payload'
import { FLAVOUR_AXES } from '@/lib/constants'
import { CONTACT } from '@/lib/contact'
import { LOTS, lexicalParagraph, POST, PRODUCERS, SITE_SEED } from './data'

type Slug = 'producers' | 'sites' | 'lots' | 'posts' | 'media'

/** Create the document only when no document with the same key exists, so re-running changes nothing and the audit log stays clean. */
async function upsert(payload: Payload, collection: Slug, key: string, value: string, data: Record<string, unknown>) {
  const found = await payload.find({
    collection,
    where: { [key]: { equals: value } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const existing = found.docs[0]
  if (existing) return existing
  return payload.create({ collection, data: data as never, depth: 0, overrideAccess: true })
}

export async function seed(payload: Payload, mediaDir = path.resolve(process.cwd(), 'public/media')) {
  const log = (m: string) => payload.logger.info(`seed: ${m}`)

  // Site photos (one upload per file name; the alt text is a draft for the client to approve).
  const mediaIds = new Map<string, number | string>()
  for (const s of SITE_SEED) {
    // Keyed on the alt text: the stored file name gains a suffix when a file with that name already exists.
    const alt = `${s.name}, ${s.place}`
    const found = await payload.find({
      collection: 'media',
      where: { alt: { equals: alt } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const doc =
      found.docs[0] ??
      (await payload.create({
        collection: 'media',
        data: {
          alt,
          credit: '[PLACEHOLDER — client to confirm]',
          licence: '[PLACEHOLDER — client to confirm]',
        } as never,
        filePath: path.join(mediaDir, `${s.image}.webp`),
        depth: 0,
        overrideAccess: true,
      }))
    mediaIds.set(s.slug, doc.id)
  }
  log(`${mediaIds.size} site photos`)

  const siteIds = new Map<string, number | string>()
  for (const s of SITE_SEED) {
    const doc = await upsert(payload, 'sites', 'slug', s.slug, {
      slug: s.slug,
      name: s.name,
      kind: s.kind,
      place: s.place,
      zone: { label: s.place },
      facts: s.facts.map((fact) => ({ fact })),
      photos: [mediaIds.get(s.slug)],
    })
    siteIds.set(s.slug, doc.id)
  }
  log(`${siteIds.size} sites`)

  const producerIds = new Map<string, number | string>()
  for (const p of PRODUCERS) {
    // Consent is NOT on file, so the names stay hidden from the public until the client supplies the forms.
    const doc = await upsert(payload, 'producers', 'name', p.name, { ...p, consentOnFile: false, showName: false })
    producerIds.set(p.name, doc.id)
  }
  log(`${producerIds.size} producers (names hidden: no consent on file)`)

  for (const l of LOTS) {
    await upsert(payload, 'lots', 'lotId', l.lotId, {
      lotId: l.lotId,
      name: l.name,
      isTokuma: l.tokuma,
      producer: 'producer' in l ? producerIds.get(l.producer) : undefined,
      site: 'site' in l ? siteIds.get(l.site) : undefined,
      exporterOfRecord: 'to-verify',
      process: l.process,
      grade: l.grade,
      score: l.score,
      elevation: l.elevation,
      harvest: '2025/26',
      notes: l.notes.map((note) => ({ note })),
      moisture: l.moisture,
      waterActivity: l.waterActivity,
      bags: l.bags,
      status: l.status,
      sampleAvailable: l.sample,
      flavourProfile: Object.fromEntries(FLAVOUR_AXES.map((a, i) => [a, l.prof[i]])),
      illustrative: true,
      signOffStatus: 'approved',
      published: true,
    })
  }
  log(`${LOTS.length} illustrative lots`)

  await upsert(payload, 'posts', 'slug', POST.slug, {
    slug: POST.slug,
    title: POST.title,
    excerpt: POST.excerpt,
    body: lexicalParagraph(POST.text),
    legalReview: 'not-needed',
    publishedAt: '2026-01-01T00:00:00.000Z',
    published: true,
  })
  log('1 journal post')

  // Only fill the settings when they are empty, so re-running never overwrites an admin's edit.
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })
  if (!settings.phones?.length) {
    await payload.updateGlobal({
      slug: 'site-settings',
      data: { contactEmail: CONTACT.email, phones: [{ label: 'Phone', number: CONTACT.phone }] },
      overrideAccess: true,
    })
  }
  log('site settings')
}
