import type { PageKey } from './pages'

/** The drawing styles. Each page uses one, and no two pages share. */
export const BACKDROPS = [
  'cherries', // botanical engraving: a cherry branch with hatched leaves
  'steam', // rising steam
  'gear', // seamless repeat of brewing gear
  'globe', // globe and trade routes
  'beans', // scattered beans
  'contours', // altitude contour lines
  'sprouts', // seedlings in rows
  'engrave', // engraving-style farm sketch
  'signal', // signal arcs and a reading line
  'burlap', // woven jute threads
  'rings', // cupping wheel rings
  'compass', // compass rose and a route
  'stains', // watercolour coffee rings and splatter
  'cups', // monoline cups, moka pots and swirls
  'pouches', // rows of sample pouches
  'waves', // abstract arcs and bands
  'diag', // fine diagonal weave
  'dotgrid', // dot grid
] as const
export type Backdrop = (typeof BACKDROPS)[number]

/** The paper texture laid over a page body, where one suits the page. */
export type Texture = 'paper' | 'linen'

export interface BackdropSpec {
  /** The drawing. */
  art: Backdrop
  /** The photograph behind the page header. */
  photo?: string
  /** A silent looping film behind the page header, over the photograph. */
  video?: 'v-beans' | 'v-cherries' | 'v-farm' | 'v-splash'
  /** How far the film is dimmed. A film is dimmed harder than a still, because its brightest frame is what counts. */
  videoBright?: 25 | 35 | 45 | 55 | 65 | 80
  /** A texture over the page body. */
  texture?: Texture
  /** How far the photograph is dimmed, as a percentage, chosen from how bright the photograph itself is. */
  bright?: 45 | 55 | 65 | 80 | 100
}

/** One composition per page, so no two pages look alike. */
export const PAGE_BACKDROP: Partial<Record<PageKey, BackdropSpec>> = {
  about: { art: 'cherries', photo: 'u-about', bright: 100, video: 'v-cherries', videoBright: 25 },
  services: { art: 'steam', photo: 'u-services', bright: 65 },
  servicesLocal: { art: 'gear', photo: 'u-local', bright: 100 },
  servicesInternational: { art: 'globe', photo: 'u-intl', bright: 45 },
  coffee: { art: 'beans', photo: 'u-coffee', bright: 80, video: 'v-beans', videoBright: 25 },
  sites: { art: 'contours', photo: 'u-sites', bright: 80, video: 'v-farm', videoBright: 25 },
  addisDirect: { art: 'sprouts', photo: 'u-direct', bright: 45 },
  addisCoffeeProject: { art: 'engrave', photo: 'u-project', bright: 55 },
  traceIq: { art: 'signal', photo: 'u-trace', bright: 45 },
  juteBag: { art: 'burlap', photo: 'u-jute', bright: 55, texture: 'linen' },
  taste: { art: 'rings', photo: 'u-taste', bright: 100, video: 'v-splash', videoBright: 25 },
  visits: { art: 'compass', photo: 'u-visits', bright: 80, texture: 'paper' },
  journal: { art: 'stains', photo: 'u-journal', bright: 80, texture: 'paper' },
  contact: { art: 'cups', photo: 'u-contact', bright: 80 },
  sampleBox: { art: 'pouches', photo: 'u-sample', bright: 45 },
  portal: { art: 'waves' },
  privacy: { art: 'diag', texture: 'paper' },
  terms: { art: 'dotgrid', texture: 'paper' },
}

/** Repeating drawings cover the whole header, so they are drawn fainter than a single scene. */
export const DENSE: ReadonlySet<Backdrop> = new Set<Backdrop>(['burlap', 'diag', 'dotgrid', 'beans', 'gear'])

/** The photograph behind a lot card, chosen so the card shows what its process is. */
export const PROCESS_PHOTO: Record<string, string> = {
  Washed: 'p-drop',
  Natural: 'p-basket',
  Honey: 'p-pour',
  Experimental: 'p-ember',
}
