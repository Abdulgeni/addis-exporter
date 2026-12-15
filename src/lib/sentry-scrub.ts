// What may leave the site in an error report. Reports go to a third party, so this runs on every event before it is
// sent and removes anything that identifies a person or could let someone sign in: cookies, authorization and
// password-reset tokens, request bodies (which hold form contents), email addresses and internet addresses.
type Obj = Record<string, unknown>

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g
const TOKEN_IN_TEXT = /(token|password|secret|authorization|cookie)(["'\s:=]+)[^\s"',;&]+/gi
const HEX_TOKEN = /\b[0-9a-f]{32,}\b/gi
const SENSITIVE_HEADERS = [
  'cookie',
  'set-cookie',
  'authorization',
  'x-forwarded-for',
  'x-real-ip',
  'cf-connecting-ip',
  'x-ratelimit-bypass',
]
const SENSITIVE_QUERY = /([?&#](?:token|t|password|key|secret|code)=)[^&#\s]+/gi

export function scrubText(s: string): string {
  return s.replace(EMAIL, '[email]').replace(TOKEN_IN_TEXT, '$1$2[removed]').replace(HEX_TOKEN, '[removed]')
}

export function scrubUrl(url: string): string {
  return url.replace(SENSITIVE_QUERY, '$1[removed]').replace(/#.*$/, '')
}

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)

function scrubValue(v: unknown, depth = 0): unknown {
  if (typeof v === 'string') return scrubText(v)
  if (depth > 6) return '[removed]'
  if (Array.isArray(v)) return v.map((x) => scrubValue(x, depth + 1))
  if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scrubValue(x, depth + 1)]))
  return v
}

/** Cleans one Sentry event (errors and transactions alike). Returns the same shape, never throws. */
export function scrubEvent<T extends Obj>(event: T): T {
  try {
    const e = structuredClone(event) as Obj
    delete e.user
    const req = e.request
    if (isObj(req)) {
      delete req.cookies
      delete req.data
      delete req.env
      if (typeof req.url === 'string') req.url = scrubUrl(req.url)
      if (typeof req.query_string === 'string') req.query_string = '[removed]'
      if (isObj(req.headers)) {
        for (const h of Object.keys(req.headers)) if (SENSITIVE_HEADERS.includes(h.toLowerCase())) delete req.headers[h]
      }
    }
    if (isObj(e.contexts) && isObj(e.contexts.request)) delete e.contexts.request
    for (const key of ['message', 'transaction'] as const) {
      if (typeof e[key] === 'string') e[key] = scrubUrl(scrubText(e[key] as string))
    }
    for (const key of ['exception', 'breadcrumbs', 'extra', 'tags', 'spans'] as const) {
      if (e[key] !== undefined) e[key] = scrubValue(e[key])
    }
    // Breadcrumb addresses can carry tokens in the query string or fragment.
    if (Array.isArray(e.breadcrumbs)) {
      for (const b of e.breadcrumbs as Obj[]) {
        if (isObj(b.data))
          for (const k of ['url', 'from', 'to'])
            if (typeof b.data[k] === 'string') b.data[k] = scrubUrl(b.data[k] as string)
      }
    }
    return e as T
  } catch {
    // If cleaning itself fails, send a bare event rather than risk sending the original.
    return {
      event_id: (event as Obj).event_id,
      level: 'error',
      message: 'event dropped by the scrubber',
    } as unknown as T
  }
}

/** The numbers the browser and the server both use. Sentry is off unless a DSN is set. */
export function sentryOptions(env: Record<string, string | undefined> = process.env) {
  const rate = Number(env.SENTRY_TRACES_SAMPLE_RATE ?? 0.1)
  return {
    environment: env.SENTRY_ENVIRONMENT ?? env.VERCEL_ENV ?? env.NODE_ENV ?? 'development',
    release: env.VERCEL_GIT_COMMIT_SHA,
    sendDefaultPii: false,
    tracesSampleRate: Number.isFinite(rate) && rate >= 0 && rate <= 1 ? rate : 0.1,
    maxBreadcrumbs: 30,
  }
}
