// A drawn outline of Ethiopia and zone-level positions, as [longitude, latitude]. The outline is simplified: it is an
// illustration of where the sites are, not a survey map. Positions are zones, never farms (client decision 2).
export const OUTLINE: [number, number][] = [
  [36.5, 14.3],
  [37.9, 14.9],
  [38.5, 14.4],
  [39.1, 14.7],
  [40.2, 14.5],
  [41.2, 13.6],
  [42.4, 12.5],
  [41.8, 11.9],
  [41.8, 10.9],
  [42.9, 11.0],
  [43.1, 9.9],
  [44.0, 9.0],
  [45.0, 8.6],
  [46.6, 8.0],
  [47.9, 8.0],
  [47.0, 6.4],
  [44.9, 4.9],
  [43.0, 4.6],
  [41.9, 3.95],
  [40.0, 3.9],
  [39.0, 3.5],
  [38.1, 3.6],
  [36.9, 4.4],
  [35.9, 4.7],
  [35.0, 5.3],
  [34.1, 6.3],
  [34.0, 7.3],
  [33.2, 8.4],
  [34.1, 9.5],
  [34.6, 10.7],
  [35.2, 11.8],
  [36.1, 12.7],
]
export const ZONES = {
  gera: { lon: 36.2, lat: 7.75 },
  south: { lon: 38.6, lat: 5.95 },
  addis: { lon: 38.75, lat: 9.03 },
} as const

export const MAP_W = 620
export const MAP_H = 500
const K = 40
export const project = ([lon, lat]: readonly [number, number]): [number, number] => [
  Math.round((lon - 32.5) * K * 10) / 10,
  Math.round((15.2 - lat) * K * 10) / 10,
]
export const outlinePath = () => `${OUTLINE.map((p, i) => `${i ? 'L' : 'M'}${project(p).join(',')}`).join(' ')}Z`
/** Gera to Addis Ababa, then east towards the port: a gentle curve through each point. */
export function routePath() {
  const g = project([ZONES.gera.lon, ZONES.gera.lat])
  const s = project([ZONES.south.lon, ZONES.south.lat])
  const a = project([ZONES.addis.lon, ZONES.addis.lat])
  const out = project([43.2, 10.6])
  return {
    gera: `M${g[0]},${g[1]} Q${g[0] + 60},${g[1] - 70} ${a[0]},${a[1]}`,
    south: `M${s[0]},${s[1]} Q${s[0] + 10},${s[1] - 80} ${a[0]},${a[1]}`,
    port: `M${a[0]},${a[1]} Q${a[0] + 70},${a[1] - 30} ${out[0]},${out[1]}`,
  }
}
