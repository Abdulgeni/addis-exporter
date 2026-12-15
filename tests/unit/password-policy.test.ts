import { describe, expect, it } from 'vitest'
import { MAX_PASSWORD, MIN_PASSWORD, PASSWORD_MESSAGES, passwordProblem } from '@/lib/password-policy'
import { resetEmail, resetLink, TOKEN_PATTERN } from '@/lib/password-reset'

describe('password rule', () => {
  it('accepts a long passphrase', () => {
    expect(passwordProblem('correct-horse-battery-12', 'a@x.test')).toBeNull()
    expect(passwordProblem('three unrelated words here')).toBeNull()
  })
  it('refuses short passwords at exactly the limit', () => {
    expect(passwordProblem('k7m2q9x4w8z')).toBe('short')
    expect(passwordProblem('k7m2q9x4w8z3')).toBeNull()
    expect(MIN_PASSWORD).toBe(12)
  })
  it('refuses very long ones', () => {
    expect(passwordProblem('ab'.repeat(MAX_PASSWORD))).toBe('long')
    expect(passwordProblem('a1'.repeat(MAX_PASSWORD / 2))).not.toBe('long')
  })
  it('refuses a common word dressed up with digits, symbols and case', () => {
    for (const p of [
      'Password2026!!',
      'PASSWORD123456',
      'qwerty-qwerty-2026',
      'AddisExporter#2026',
      'password-password',
    ])
      expect(passwordProblem(p), p).toBe('common')
  })
  it('refuses a password with too few different characters', () => {
    expect(passwordProblem('aaaaaaaaaaaaaa')).toBe('repetitive')
    expect(passwordProblem('abababababababab')).toBe('repetitive')
  })
  it('refuses a password built from the email address', () => {
    expect(passwordProblem('anna.keller-2030-x', 'anna.keller@example.com')).toBe('email')
    expect(passwordProblem('ANNAKELLER-is-here', 'anna.keller@example.com')).toBe('email')
    expect(passwordProblem('bob-2030-orange-x', 'ab@example.com')).toBeNull() // a very short local part is ignored
  })
  it('has a message for every problem', () => {
    for (const k of ['short', 'long', 'common', 'repetitive', 'email'] as const)
      expect(PASSWORD_MESSAGES[k]).toMatch(/\w/)
  })
})

describe('reset link and email', () => {
  it('puts the token after the # and keeps the locale', () => {
    expect(resetLink('https://addisexporter.com/', 'om', 'a'.repeat(40))).toBe(
      `https://addisexporter.com/om/portal/reset#token=${'a'.repeat(40)}`,
    )
  })
  it('says the link works once and for one hour, and what to do if unasked', () => {
    const m = resetEmail('https://x.test/en/portal/reset#token=abc')
    expect(m.text).toContain('https://x.test/en/portal/reset#token=abc')
    expect(m.text).toMatch(/once/)
    expect(m.text).toMatch(/one hour/)
    expect(m.text).toMatch(/did not ask/)
  })
  it('only accepts tokens in the shape Payload makes', () => {
    expect(TOKEN_PATTERN.test('0123456789abcdef'.repeat(2) + '01234567')).toBe(true)
    for (const t of ['', 'xyz', 'A'.repeat(40), '0'.repeat(39), '0'.repeat(41), '../etc/passwd'])
      expect(TOKEN_PATTERN.test(t)).toBe(false)
  })
})
