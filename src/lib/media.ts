// Photographs used on the marketing pages. Sizes are the real file sizes so the browser can reserve space (no layout shift).
// Alt text describes what is in each picture; the client should review wording and supply credits (Media collection).
export type Photo = {
  src: string
  w: number
  h: number
  alt: string
  srcSmall?: string
  wSmall?: number
  hSmall?: number
}

export const PHOTO = {
  about: {
    src: '/media/a-about.webp',
    w: 1920,
    h: 872,
    alt: 'Workers in bright clothes walking between yellow-covered drying beds on a hillside coffee station',
    srcSmall: '/media/a-about-900p.webp',
    wSmall: 900,
    hSmall: 900,
  },
  mill: {
    src: '/media/c-mill.webp',
    w: 900,
    h: 675,
    alt: 'A woman sorts green coffee by hand at the mill while colleagues work behind her',
  },
  localQc: {
    src: '/media/c-localqc.webp',
    w: 900,
    h: 675,
    alt: 'A cupper pours hot water over coffee samples at the Addis Exporter cupping table',
  },
  packaging: {
    src: '/media/c-packaging.webp',
    w: 640,
    h: 480,
    alt: 'A smiling worker sits among jute coffee bags holding two sealed sample bags',
  },
  intlQc: {
    src: '/media/c-intlqc.webp',
    w: 900,
    h: 675,
    alt: 'Cuppers pour and smell coffee samples at a long cupping table',
  },
  sourcing: {
    src: '/media/c-sourcing.webp',
    w: 900,
    h: 675,
    alt: 'A quality specialist in a lab coat prepares cupping samples',
  },
  visits: {
    src: '/media/c-visits.webp',
    w: 900,
    h: 675,
    alt: 'A group of visitors cupping coffee together in the Addis Exporter cupping lab',
  },
  direct: {
    src: '/media/m-direct.webp',
    w: 1100,
    h: 880,
    alt: 'Tokuma Coffee Farmers raise joined hands beside a drying bed of red cherry',
  },
  journal: {
    src: '/media/j-blog.webp',
    w: 1200,
    h: 800,
    alt: 'A woman in a yellow headscarf turns drying coffee cherries on a raised bed under a clear sky',
  },
  beds: { src: '/media/l-beds.webp', w: 1600, h: 533, alt: 'Long raised drying beds of coffee at a washing station' },
  canopy: {
    src: '/media/h0-canopy-1920.webp',
    w: 1920,
    h: 1200,
    alt: 'Shade-grown coffee under forest canopy in the ADDIS Coffee Project landscape',
    srcSmall: '/media/h0-canopy-640p.webp',
    wSmall: 640,
    hSmall: 800,
  },
} satisfies Record<string, Photo>

// The seven chapters of the home film, in order. Text comes from messages (film.chapters).
export const FILM: {
  id: string
  src: string
  srcSmall: string
  w: number
  h: number
  wSmall: number
  hSmall: number
  alt: string
}[] = [
  {
    id: 'origin',
    // Same files as the home hero, so the browser already has them and fetches nothing extra.
    src: '/media/h0-canopy-1920.webp',
    srcSmall: '/media/h0-canopy-640p.webp',
    w: 1920,
    h: 1200,
    wSmall: 640,
    hSmall: 800,
    alt: 'Shade-grown coffee under forest canopy',
  },
  {
    id: 'harvest',
    src: '/media/h1-basket-1280.webp',
    srcSmall: '/media/h1-basket-900p.webp',
    w: 1280,
    h: 800,
    wSmall: 682,
    hSmall: 853,
    alt: 'Ripe red coffee cherries in a woven basket',
  },
  {
    id: 'drying',
    src: '/media/h2-rainbow-1440.webp',
    srcSmall: '/media/h2-rainbow-900p.webp',
    w: 1440,
    h: 900,
    wSmall: 900,
    hSmall: 1125,
    alt: 'Red cherry drying on beds under a rainbow',
  },
  {
    id: 'mill',
    src: '/media/h3-sorting-1440.webp',
    srcSmall: '/media/h3-sorting-900p.webp',
    w: 1440,
    h: 900,
    wSmall: 900,
    hSmall: 1125,
    alt: 'Women hand-sorting green coffee on a sorting table',
  },
  {
    id: 'sampler',
    src: '/media/h4-sampler-1440.webp',
    srcSmall: '/media/h4-sampler-900p.webp',
    w: 1440,
    h: 900,
    wSmall: 900,
    hSmall: 1125,
    alt: 'Two visitors holding sealed Ecotact sample bags above a table of samples',
  },
  {
    id: 'sea',
    src: '/media/h5-ocean-bg.webp',
    srcSmall: '/media/h5-ocean-bg.webp',
    w: 1280,
    h: 720,
    wSmall: 1280,
    hSmall: 720,
    alt: '',
  },
  {
    id: 'cup',
    src: '/media/h6-cupping-1440.webp',
    srcSmall: '/media/h6-cupping-900p.webp',
    w: 1440,
    h: 900,
    wSmall: 900,
    hSmall: 1125,
    alt: 'Hot water poured over coffee in glasses at a cupping table',
  },
]
