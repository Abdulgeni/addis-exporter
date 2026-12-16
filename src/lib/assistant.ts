// The guided assistant. It never calls a service: every answer is a message key in messages/*.json (namespace
// "assistant.a"), chosen by simple keyword scoring. Answers only restate what the site already says, so it cannot
// invent a price or a promise. Anything it does not know goes to the team.

export type Action =
  | { kind: 'page'; href: string; label: string } // label: key under assistant.links
  | { kind: 'mail' }
  | { kind: 'tel' }

export type Intent = { id: string; keywords: string[]; actions: Action[] }

const page = (href: string, label: string): Action => ({ kind: 'page', href, label })
const MAIL: Action = { kind: 'mail' }
const TEL: Action = { kind: 'tel' }

export const INTENTS: Intent[] = [
  { id: 'hello', keywords: ['hi', 'hello', 'hey', 'selam', 'akkam', 'good morning', 'good afternoon'], actions: [] },
  {
    id: 'samples',
    keywords: ['sample', 'samples', 'dhl', 'courier', 'shipping', 'ship', 'send me', 'sample box', 'try'],
    actions: [page('/sample-box', 'samples'), page('/coffee', 'offer')],
  },
  {
    id: 'offer',
    keywords: [
      'offer',
      'lots',
      'lot',
      'available',
      'catalogue',
      'catalog',
      'list',
      'score',
      'cupping',
      'grade',
      'passport',
      'tokuma',
    ],
    actions: [page('/coffee', 'offer'), page('/tools/taste', 'taste')],
  },
  {
    id: 'price',
    keywords: ['price', 'prices', 'pricing', 'cost', 'how much', 'fob', 'rate', 'expensive', 'cheap', 'usd', 'dollar'],
    actions: [page('/contact', 'contact'), MAIL],
  },
  {
    id: 'quote',
    keywords: [
      'quote',
      'quotation',
      'proposal',
      'buy',
      'order',
      'purchase',
      'bulk',
      'container',
      'tender',
      'pay',
      'payment',
    ],
    actions: [page('/services', 'about'), page('/contact', 'contact')],
  },
  {
    id: 'visits',
    keywords: [
      'visit',
      'visits',
      'tour',
      'trip',
      'travel',
      'come to',
      'see the farm',
      'cupping session',
      'appointment',
      'meet',
    ],
    actions: [page('/visits', 'visits')],
  },
  {
    id: 'local',
    keywords: ['mill', 'milling', 'ecotact', 'local', 'packaging', 'storage'],
    actions: [page('/services/local', 'local')],
  },
  {
    id: 'international',
    keywords: ['international', 'logistics', 'export', 'sourcing', 'import', 'abroad'],
    actions: [page('/services/international', 'international')],
  },
  {
    id: 'services',
    keywords: ['service', 'services', 'what do you do', 'offer you', 'help with'],
    actions: [page('/services/local', 'local'), page('/services/international', 'international')],
  },
  {
    id: 'traceIq',
    keywords: ['trace', 'trace iq', 'tracking', 'track', 'temperature', 'humidity', 'logger', 'sensor', 'monitor'],
    actions: [page('/tools/trace-iq', 'traceIq')],
  },
  {
    id: 'jute',
    keywords: ['jute', 'bag', 'bags', 'sack', 'design a bag', 'print'],
    actions: [page('/tools/jute-bag', 'jute')],
  },
  {
    id: 'sites',
    keywords: [
      'site',
      'sites',
      'farm',
      'farms',
      'gera',
      'origin',
      'washing station',
      'station',
      'where',
      'region',
      'map',
      'uraga',
    ],
    actions: [page('/sites', 'sites')],
  },
  {
    id: 'direct',
    keywords: ['direct', 'addis direct', 'farmers', 'producer', 'producers', 'proceeds', 'traceable', 'fair'],
    actions: [page('/projects/addis-direct', 'direct')],
  },
  {
    id: 'about',
    keywords: ['about', 'history', '1972', 'who are you', 'founded', 'established', 'company', 'since when'],
    actions: [page('/about', 'about')],
  },
  {
    id: 'contact',
    keywords: [
      'contact',
      'phone',
      'call',
      'email',
      'mail',
      'address',
      'reach',
      'talk to',
      'speak to',
      'human',
      'person',
      'team',
      'whatsapp',
    ],
    actions: [MAIL, TEL, page('/contact', 'contact')],
  },
  {
    id: 'languages',
    keywords: ['language', 'languages', 'amharic', 'oromo', 'oromoo', 'afaan', 'translate', 'translation', 'english'],
    actions: [],
  },
  {
    id: 'taste',
    keywords: [
      'taste',
      'flavour',
      'flavor',
      'recommend',
      'suggest',
      'fruity',
      'floral',
      'sweet',
      'acidity',
      'wheel',
      'notes',
    ],
    actions: [page('/tools/taste', 'taste')],
  },
  {
    id: 'certs',
    keywords: [
      'certificate',
      'certificates',
      'certified',
      'organic',
      'fairtrade',
      'rainforest',
      'eudr',
      'ppwr',
      'compliance',
      'membership',
    ],
    actions: [MAIL],
  },
]

export const FALLBACK: Intent = { id: 'fallback', keywords: [], actions: [MAIL, TEL, page('/contact', 'contact')] }

/** The questions offered as buttons, in order. Each maps to an intent id. */
export const QUICK: { id: string; chip: string }[] = [
  { id: 'samples', chip: 'samples' },
  { id: 'offer', chip: 'offer' },
  { id: 'price', chip: 'price' },
  { id: 'visits', chip: 'visits' },
  { id: 'services', chip: 'services' },
  { id: 'sites', chip: 'sites' },
  { id: 'taste', chip: 'taste' },
  { id: 'contact', chip: 'contact' },
]

export const intentById = (id: string): Intent => INTENTS.find((i) => i.id === id) ?? FALLBACK

const words = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)

/**
 * Scores each intent by how many of its keywords appear in the question (whole words, or whole phrases).
 * Returns null when nothing matches, so the caller hands the visitor to the team instead of guessing.
 */
export function matchIntent(input: string): Intent | null {
  const text = ` ${words(input).join(' ')} `
  if (text.trim() === '') return null
  let best: Intent | null = null
  let bestScore = 0
  for (const intent of INTENTS) {
    let score = 0
    for (const k of intent.keywords) {
      if (text.includes(` ${words(k).join(' ')} `)) score += k.includes(' ') ? 2 : 1
    }
    // A greeting only wins when it is the whole message, so "hi, what does a visit cost" is not answered with a hello.
    if (intent.id === 'hello' && words(input).length > 3) score = 0
    if (score > bestScore) {
      best = intent
      bestScore = score
    }
  }
  return best
}
