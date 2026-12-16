import type { PageKey } from './pages'

export const BACKDROPS = [
  'branch',
  'steam',
  'grind',
  'globe',
  'beans',
  'contours',
  'sprouts',
  'terraces',
  'signal',
  'weave',
  'rings',
  'compass',
  'cuprings',
  'ripples',
  'pouches',
  'hex',
  'diag',
  'dotgrid',
] as const
export type Backdrop = (typeof BACKDROPS)[number]

/** One drawing per page, each about the page's own subject, so no two pages share a background. */
export const PAGE_BACKDROP: Partial<Record<PageKey, Backdrop>> = {
  about: 'branch',
  services: 'steam',
  servicesLocal: 'grind',
  servicesInternational: 'globe',
  coffee: 'beans',
  sites: 'contours',
  addisDirect: 'sprouts',
  addisCoffeeProject: 'terraces',
  traceIq: 'signal',
  juteBag: 'weave',
  taste: 'rings',
  visits: 'compass',
  journal: 'cuprings',
  contact: 'ripples',
  sampleBox: 'pouches',
  portal: 'hex',
  privacy: 'diag',
  terms: 'dotgrid',
}

/** A real photograph laid under the drawing, where the site has one that fits the page. Kept small (under 120 KB each). */
export const PAGE_PHOTO: Partial<Record<PageKey, string>> = {
  about: 'a-about-900p',
  services: 'c-sourcing',
  servicesLocal: 'c-mill',
  servicesInternational: 'c-intlqc',
  coffee: 'h1-basket-900p',
  sites: 's-tula',
  addisDirect: 'h3-sorting-900p',
  addisCoffeeProject: 'h6-cupping-900p',
  traceIq: 'traceiq-poster',
  taste: 'h2-rainbow-900p',
  visits: 'c-visits',
  journal: 'j-blog',
  sampleBox: 'h4-sampler-900p',
}
