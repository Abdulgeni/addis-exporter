export type MailAttachment = { filename: string; content: string } // content is base64
export type Mail = { to: string; subject: string; text: string; replyTo?: string; attachments?: MailAttachment[] }
export type MailResult = { sent: boolean; reason?: string }
type Env = Record<string, string | undefined>

/**
 * Sends one plain-text email through Resend's REST API. No key means "not sent" rather than an error, so the site
 * works before mail is set up. In Resend's test mode only the account owner's address can receive mail; any other
 * recipient is refused by Resend and reported here as not sent. The request itself is saved either way.
 */
export async function sendMail(
  mail: Mail,
  env: Env = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<MailResult> {
  const key = env.RESEND_API_KEY
  if (!key) return { sent: false, reason: 'RESEND_API_KEY is not set' }
  try {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.MAIL_FROM || 'Addis Exporter <onboarding@resend.dev>',
        to: [mail.to],
        subject: mail.subject,
        text: mail.text,
        ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
        ...(mail.attachments?.length ? { attachments: mail.attachments } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    })
    if (res.ok) return { sent: true }
    return { sent: false, reason: `Resend answered ${res.status}` }
  } catch (e) {
    return { sent: false, reason: e instanceof Error ? e.message : 'mail failed' }
  }
}
