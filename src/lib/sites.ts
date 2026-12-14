// Site facts as published on addisexporter.com (Coffee page). Client to confirm before launch.
export type Site = { slug: string; name: string; kind: string; place: string; facts: string[]; image: string }

export const SITES: Site[] = [
  {
    slug: 'atoma-wanja-kersa',
    name: 'Atoma Wanja Kersa',
    kind: 'Washing station',
    place: 'Wanja Kersa, Gera',
    image: 's-wanja',
    facts: [
      'Completed in 2023; washed and sun-dried coffee',
      'Penagos 7,000 eco-pulper that cuts water use',
      'Cherry from local out-growers, lots traced to farmer groups',
    ],
  },
  {
    slug: 'telila-kecho-anderacha',
    name: 'Telila Kecho Anderacha',
    kind: 'Washing station',
    place: 'Kecho Anderacha, Gera',
    image: 's-kecho',
    facts: ['Fine washed and honey lots', 'Traceable to producers'],
  },
  {
    slug: 'telila-tula',
    name: 'Telila Tula',
    kind: 'Newest site',
    place: 'Tula, Gera',
    image: 's-tula',
    facts: ['Naturals and experimental lots', 'Traceable to producers'],
  },
  {
    slug: 'green-spring',
    name: 'Green Spring',
    kind: 'Partner farm',
    place: 'Uraga, southern Ethiopia',
    image: 's-green',
    facts: [
      'Mainly Typica: citrus, floral and honey notes',
      'Fair prices and environmentally friendly practices with local farmers',
    ],
  },
  {
    slug: 'atoma-genji-challa',
    name: 'Atoma Genji Challa',
    kind: 'Model farm',
    place: 'Genji Challa, Gera',
    image: 's-genji',
    facts: ['Tests new agronomy techniques for the community', 'Supplies experimental lots to Telila Tula'],
  },
  {
    slug: 'atoma-yukro',
    name: 'Atoma Yukro',
    kind: 'Farm',
    place: 'Yukro, Gera',
    image: 's-yukro',
    facts: ['Sustainable, environmentally friendly farming'],
  },
]
