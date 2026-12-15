import type { Payload } from 'payload'
import { sendMail } from './mail'
import { type PasswordProblem, passwordProblem } from './password-policy'

type Send = typeof sendMail

/** The reset token as Payload makes it: 40 hex characters. Anything else is turned away before a database lookup. */
export const TOKEN_PATTERN = /^[0-9a-f]{40}$/

export const resetLink = (siteUrl: string, locale: string, token: string) =>
  // The token sits after the # so it never reaches a server log, a proxy, or another site through a Referer header.
  `${siteUrl.replace(/\/$/, '')}/${locale}/portal/reset#token=${token}`

export function resetEmail(link: string) {
  return {
    subject: 'Reset your Addis Exporter password',
    text: [
      'Someone asked to reset the password for this email address on the Addis Exporter portal.',
      '',
      'To choose a new password, open this link. It works once and expires in one hour:',
      link,
      '',
      'If you did not ask for this, ignore this email. Your password has not changed.',
    ].join('\n'),
  }
}

/**
 * Starts a reset for an email address. It never tells the caller whether the address has an account: an unknown
 * address does nothing and returns normally. Failures are logged, not thrown, for the same reason.
 */
export async function startReset(
  payload: Payload,
  email: string,
  opts: { locale: string; siteUrl: string; send?: Send },
): Promise<void> {
  try {
    const address = email.trim().toLowerCase()
    const found = await payload.find({
      collection: 'users',
      where: { email: { equals: address } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (!found.docs[0]) return
    // disableEmail: Payload's own mail would point at the admin screens; this site sends its own, with its own link.
    const token = await payload.forgotPassword({
      collection: 'users',
      data: { email: address },
      disableEmail: true,
      overrideAccess: true,
    })
    const mail = resetEmail(resetLink(opts.siteUrl, opts.locale, token))
    const res = await (opts.send ?? sendMail)({ to: address, ...mail })
    if (!res.sent) console.warn('password reset email not sent:', res.reason)
  } catch (e) {
    console.error('password reset could not be started', e instanceof Error ? e.message : e)
  }
}

export type FinishResult = { ok: true } | { ok: false; error: 'invalid' | PasswordProblem }

/**
 * Sets a new password from a reset token. The password must meet the site rule, including the check against the
 * account's own email address, which is why the token is looked up first. Payload ends every existing session and
 * clears any sign-in lockout. A weak password does not use up the link.
 */
export async function finishReset(payload: Payload, token: string, password: string): Promise<FinishResult> {
  if (!TOKEN_PATTERN.test(token)) return { ok: false, error: 'invalid' }
  try {
    const found = await payload.find({
      collection: 'users',
      where: {
        and: [
          { resetPasswordToken: { equals: token } },
          { resetPasswordExpiration: { greater_than: new Date().toISOString() } },
        ],
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      showHiddenFields: true,
    })
    const account = found.docs[0]
    if (!account) return { ok: false, error: 'invalid' }
    const problem = passwordProblem(password, account.email)
    if (problem) return { ok: false, error: problem }
    await payload.resetPassword({ collection: 'users', data: { token, password }, overrideAccess: true })
    return { ok: true }
  } catch {
    return { ok: false, error: 'invalid' }
  }
}
