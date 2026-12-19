// Every public page in the site map (Phase 3 plan, section 2). Used by the header, the page
// directory on the home page, the sitemap and the end-to-end tests.
export type PageKey =
  | 'home'
  | 'about'
  | 'services'
  | 'servicesLocal'
  | 'servicesInternational'
  | 'coffee'
  | 'sites'
  | 'addisDirect'
  | 'addisCoffeeProject'
  | 'traceIq'
  | 'juteBag'
  | 'taste'
  | 'visits'
  | 'journal'
  | 'contact'
  | 'sampleBox'
  | 'privacy'
  | 'terms'
  | 'portal'

export type PageDef = { key: PageKey; path: string; module: string; nav?: boolean }

export const PAGES: PageDef[] = [
  { key: 'home', path: '/', module: 'M3' },
  { key: 'about', path: '/about', module: 'M3', nav: true },
  { key: 'services', path: '/services', module: 'M3', nav: true },
  { key: 'servicesLocal', path: '/services/local', module: 'M3' },
  { key: 'servicesInternational', path: '/services/international', module: 'M3' },
  { key: 'coffee', path: '/coffee', module: 'M4', nav: true },
  { key: 'sites', path: '/sites', module: 'M3', nav: true },
  { key: 'addisDirect', path: '/projects/addis-direct', module: 'M3', nav: true },
  { key: 'addisCoffeeProject', path: '/projects/addis-coffee-project', module: 'M3' },
  { key: 'traceIq', path: '/tools/trace-iq', module: 'M7', nav: true },
  { key: 'juteBag', path: '/tools/jute-bag', module: 'M6' },
  { key: 'taste', path: '/tools/taste', module: 'M11', nav: true },
  { key: 'visits', path: '/visits', module: 'M5', nav: true },
  { key: 'journal', path: '/journal', module: 'M3', nav: true },
  { key: 'contact', path: '/contact', module: 'M3', nav: true },
  { key: 'sampleBox', path: '/sample-box', module: 'M4' },
  { key: 'privacy', path: '/legal/privacy', module: 'M9' },
  { key: 'terms', path: '/legal/terms', module: 'M9' },
  { key: 'portal', path: '/portal', module: 'M8' },
]

export const pageByKey = (key: PageKey): PageDef => {
  const p = PAGES.find((x) => x.key === key)
  if (!p) throw new Error(`Unknown page ${key}`)
  return p
}
