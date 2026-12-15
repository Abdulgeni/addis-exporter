// Load test for a running site (a production build: `pnpm build && pnpm start`). Usage:
//   node tests/load/run.mjs [baseUrl] [seconds] [connections]
// To keep the form limits from answering 429 to the test itself, start the SITE with RATE_LIMIT_BYPASS_TOKEN set and
// run this with the same value in LOAD_BYPASS_TOKEN. Never point it at the live site without telling the host first.
import autocannon from 'autocannon'

const base = (process.argv[2] ?? 'http://localhost:3100').replace(/\/$/, '')
const seconds = Number(process.argv[3] ?? 10)
const connections = Number(process.argv[4] ?? 20)
const token = process.env.LOAD_BYPASS_TOKEN
const bypass = token ? { 'x-ratelimit-bypass': token } : {}

const targets = [
  { name: 'Home (en)', path: '/en' },
  { name: 'Coffee list (en)', path: '/en/coffee' },
  { name: 'About (am)', path: '/am/about' },
  { name: 'Sitemap', path: '/sitemap.xml' },
  { name: 'Share image', path: '/og/default' },
  {
    name: 'Visit form, invalid body',
    path: '/api/visit-requests',
    method: 'POST',
    headers: { 'content-type': 'application/json', ...bypass },
    body: '{}',
    expectStatus: 422,
  },
]

const ms = (n) => `${Math.round(n)} ms`
const rows = []
for (const t of targets) {
  const r = await autocannon({
    url: base + t.path,
    method: t.method ?? 'GET',
    headers: t.headers,
    body: t.body,
    connections,
    duration: seconds,
  })
  const ok = t.expectStatus ? r[`${String(t.expectStatus)[0]}xx`] : r['2xx']
  rows.push({
    name: t.name,
    'req/s': Math.round(r.requests.average),
    p50: ms(r.latency.p50),
    p97_5: ms(r.latency.p97_5),
    p99: ms(r.latency.p99),
    'as expected': `${ok}/${r.requests.total}`,
    429: r.non2xx && token === undefined ? undefined : 0,
    errors: r.errors + r.timeouts,
  })
}
console.table(rows.map(({ 429: _drop, ...rest }) => rest))
const bad = rows.filter((r) => r.errors > 0)
if (bad.length) {
  console.error(`Errors or timeouts on: ${bad.map((b) => b.name).join(', ')}`)
  process.exit(1)
}
