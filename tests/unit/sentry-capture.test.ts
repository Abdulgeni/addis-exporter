import { createServer, type Server } from 'node:http'
import { gunzipSync } from 'node:zlib'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// A real Sentry client sends a real report to a small local server that stands in for sentry.io. This proves the wiring
// (instrumentation.ts, the scrubber and the SDK together) without needing an account.
let server: Server
const received: string[] = []
let port = 0

beforeAll(async () => {
  server = createServer((req, res) => {
    const chunks: Buffer[] = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => {
      let body = Buffer.concat(chunks)
      if (req.headers['content-encoding'] === 'gzip') body = gunzipSync(body)
      received.push(body.toString('utf8'))
      res.writeHead(200, { 'Content-Type': 'application/json' }).end('{}')
    })
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  port = (server.address() as { port: number }).port
})
afterAll(() => new Promise<void>((r) => server.close(() => r())))

describe('error reports', () => {
  it('stay off when no DSN is set', async () => {
    process.env.SENTRY_DSN = ''
    process.env.NEXT_RUNTIME = 'nodejs'
    const { register } = await import('../../src/instrumentation')
    await register()
    const Sentry = await import('@sentry/nextjs')
    expect(Sentry.getClient()).toBeUndefined()
    expect(received).toHaveLength(0)
  })

  it('reach the server, with the person and the secrets taken out', async () => {
    process.env.SENTRY_DSN = `http://publickey@127.0.0.1:${port}/1`
    process.env.NEXT_RUNTIME = 'nodejs'
    const { register, onRequestError } = await import('../../src/instrumentation')
    await register()
    const Sentry = await import('@sentry/nextjs')
    expect(Sentry.getClient()).toBeDefined()

    // Built from pieces: the SDK attaches a few lines of source code around each stack frame, and a literal in this
    // file would show up there and look like a leak.
    const email = ['anna', 'example.com'].join('@')
    const ip = ['203', '0', '113', '9'].join('.')
    const token = '0123456789abcdef'.repeat(2) + '01234567'
    const jwt = ['JWT', 'SECRET'].join('')
    const cookie = `session=${jwt}`
    await onRequestError(
      new Error(`quote failed for ${email}`),
      {
        path: `/api/quotes?token=${token}`,
        method: 'POST',
        headers: { cookie, authorization: 'JWT abc', 'x-forwarded-for': ip },
      },
      {
        routerKind: 'App Router',
        routePath: '/api/quotes',
        routeType: 'route',
      },
    )
    Sentry.captureException(new Error('plain failure'))
    await Sentry.flush(5000)

    const all = received.join('\n')
    expect(all).toContain('plain failure')
    expect(all).toContain('quote failed for [email]')
    for (const leak of [email, jwt, ip, token]) {
      expect(all, leak).not.toContain(leak)
    }
  }, 30_000)
})
