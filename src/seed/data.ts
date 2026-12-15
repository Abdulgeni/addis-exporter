import { SITES } from '@/lib/sites'

// Seed values come from the approved prototype (illustrative lots) and addisexporter.com (sites).
// Nothing here is a real offer: every lot is flagged illustrative (client decision 1).

export const PRODUCERS = [
  { name: 'Abrar Keno', collective: 'Tokuma Coffee Farmers' },
  { name: 'Nesru Aba Nura', collective: 'Tokuma Coffee Farmers' },
] as const

export const LOTS = [
  {
    lotId: 'TKM-AK-N-01',
    name: 'Natural',
    producer: 'Abrar Keno',
    tokuma: true,
    process: 'Natural',
    elevation: '1,900–2,100 m',
    grade: 'G1',
    score: 87.25,
    notes: ['Blueberry', 'Cacao nib', 'Jasmine'],
    moisture: 10.4,
    waterActivity: 0.55,
    bags: 40,
    status: 'available',
    sample: true,
    prof: [7, 8.5, 7, 7.5, 9, 8],
  },
  {
    lotId: 'TKM-NAN-W-01',
    name: 'Washed',
    producer: 'Nesru Aba Nura',
    tokuma: true,
    process: 'Washed',
    elevation: '1,950–2,150 m',
    grade: 'G1',
    score: 86.5,
    notes: ['Bergamot', 'Lemon zest', 'Black tea'],
    moisture: 10.1,
    waterActivity: 0.53,
    bags: 32,
    status: 'available',
    sample: true,
    prof: [9, 7, 6, 9, 7.5, 7.5],
  },
  {
    lotId: 'ATM-G1-W-01',
    name: 'G1 Washed',
    site: 'atoma-wanja-kersa',
    tokuma: false,
    process: 'Washed',
    elevation: 'To verify',
    grade: 'G1',
    score: 86,
    notes: ['Peach', 'Honeysuckle', 'Cane sugar'],
    moisture: 10.6,
    waterActivity: 0.56,
    bags: 120,
    status: 'reserved',
    sample: true,
    prof: [8, 8, 6.5, 8.5, 7, 7],
  },
  {
    lotId: 'TLL-N-01',
    name: 'Natural',
    tokuma: false,
    process: 'Natural',
    elevation: 'To verify',
    grade: 'G1',
    score: 85.25,
    notes: ['Strawberry', 'Dark chocolate', 'Red wine'],
    moisture: 10.8,
    waterActivity: 0.57,
    bags: 90,
    status: 'available',
    sample: false,
    prof: [6.5, 8, 8, 6, 8.5, 7.5],
  },
] as const

export const SITE_SEED = SITES.map((s) => ({
  slug: s.slug,
  name: s.name,
  kind: s.kind,
  place: s.place,
  facts: s.facts,
  image: s.image,
}))

export const POST = {
  slug: 'journal-opens-soon',
  title: 'Journal opens soon',
  excerpt: '[PLACEHOLDER — client to supply]',
  text: '[PLACEHOLDER — client to supply the first article.]',
}

/** Smallest valid Lexical document: one paragraph. */
export const lexicalParagraph = (text: string) => ({
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: 'ltr',
    children: [
      {
        type: 'paragraph',
        format: '',
        indent: 0,
        version: 1,
        direction: 'ltr',
        textFormat: 0,
        children: [{ type: 'text', text, detail: 0, format: 0, mode: 'normal', style: '', version: 1 }],
      },
    ],
  },
})
