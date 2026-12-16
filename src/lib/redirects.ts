// Addresses from the old WordPress site that must keep working after the switch-over (permanent redirects, so search
// engines move their ranking to the new page). `/` and `/coffee` need no line: the language redirect already handles them.
// Add a line here for every other old address the client lists; the tests check
// that each target is a real page. Paths are matched with or without a trailing slash.
export const LEGACY_REDIRECTS: { from: string; to: string }[] = [
  { from: '/about-us', to: '/en/about' },
  { from: '/contact-us', to: '/en/contact' },
  { from: '/blog', to: '/en/journal' },
  { from: '/international-service', to: '/en/services/international' },
  { from: '/local-service', to: '/en/services/local' },
  // An unrelated business's contact page that was on the old site; visitors who still have the link get our contact page.
  { from: '/contact-roza-fashion-beauty', to: '/en/contact' },
  // The Tokuma story. Until the article itself is moved into the journal, its summary page is the closest match.
  {
    from: '/empowering-farmers-through-direct-trade-the-story-of-tokuma-coffee-farmers',
    to: '/en/projects/addis-direct',
  },
]
