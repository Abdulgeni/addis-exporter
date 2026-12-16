// Addresses from the old WordPress site that must keep working after the switch-over (permanent redirects, so search
// engines move their ranking to the new page). Add a line here for every old address the client lists; the tests check
// that each target is a real page. Paths are matched with or without a trailing slash.
export const LEGACY_REDIRECTS: { from: string; to: string }[] = [
  { from: '/about-us', to: '/en/about' },
  // The Tokuma story. Until the article itself is moved into the journal, its summary page is the closest match.
  {
    from: '/empowering-farmers-through-direct-trade-the-story-of-tokuma-coffee-farmers',
    to: '/en/projects/addis-direct',
  },
]
