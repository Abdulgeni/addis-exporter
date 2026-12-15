import { describe, expect, it, vi } from 'vitest'
import { sendMail } from '../../src/lib/mail'

const mail = { to: 'a@example.com', subject: 'Hi', text: 'Body', replyTo: 'b@example.com' }

describe('sendMail (Resend)', () => {
  it('does nothing, without failing, when no key is set', async () => {
    const f = vi.fn()
    const r = await sendMail(mail, {}, f as never)
    expect(r.sent).toBe(false)
    expect(f).not.toHaveBeenCalled()
  })
  it('posts to Resend with the key, the default test sender and plain text only', async () => {
    const f = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }))
    const r = await sendMail(mail, { RESEND_API_KEY: 're_test' }, f as never)
    expect(r.sent).toBe(true)
    const [url, init] = f.mock.calls[0]
    expect(url).toBe('https://api.resend.com/emails')
    expect(init.headers.Authorization).toBe('Bearer re_test')
    const body = JSON.parse(init.body)
    expect(body.from).toBe('Addis Exporter <onboarding@resend.dev>')
    expect(body.to).toEqual(['a@example.com'])
    expect(body.reply_to).toBe('b@example.com')
    expect(body.html).toBeUndefined()
  })
  it('reports a refusal (for example test mode with a stranger address) as not sent', async () => {
    const f = vi.fn().mockResolvedValue(new Response('{}', { status: 403 }))
    expect(await sendMail(mail, { RESEND_API_KEY: 'k' }, f as never)).toEqual({
      sent: false,
      reason: 'Resend answered 403',
    })
  })
  it('reports a network error as not sent, without throwing', async () => {
    const f = vi.fn().mockRejectedValue(new Error('offline'))
    expect((await sendMail(mail, { RESEND_API_KEY: 'k' }, f as never)).sent).toBe(false)
  })
})
