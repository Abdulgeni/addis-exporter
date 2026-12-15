// One rule for every password on the site: staff-created, self-chosen after a reset, and set in the admin.
export const MIN_PASSWORD = 12
export const MAX_PASSWORD = 128

export type PasswordProblem = 'short' | 'long' | 'common' | 'repetitive' | 'email'

const COMMON = [
  'password',
  'passw0rd',
  'qwerty',
  'qwertyuiop',
  'letmein',
  'welcome',
  'iloveyou',
  'admin',
  'administrator',
  'changeme',
  'addisexporter',
  'addisababa',
  'ethiopia',
  'ethiopian',
  'coffee',
  'coffeeexport',
  'monkey',
  'dragon',
  'football',
  'abc',
  'abcdef',
  'abcdefgh',
  'secret',
  'test',
  'testtest',
  'default',
]

/** Why a password is not acceptable, or null when it is fine. `email` lets us refuse a password built from it. */
export function passwordProblem(password: string, email?: string): PasswordProblem | null {
  if (password.length < MIN_PASSWORD) return 'short'
  if (password.length > MAX_PASSWORD) return 'long'
  if (new Set(password).size < 5) return 'repetitive'
  // "Password2026!" is still the word "password": drop digits and symbols, then compare with the common list.
  const letters = password.toLowerCase().replace(/[^a-z]/g, '')
  if (COMMON.includes(letters) || COMMON.some((w) => w.length >= 5 && letters.split(w).join('') === '')) return 'common'
  const local =
    (email ?? '')
      .split('@')[0]
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, '') ?? ''
  if (
    local.length >= 4 &&
    password
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .includes(local)
  )
    return 'email'
  return null
}

export const PASSWORD_MESSAGES: Record<PasswordProblem, string> = {
  short: `Use at least ${MIN_PASSWORD} characters.`,
  long: `Use at most ${MAX_PASSWORD} characters.`,
  common: 'That password is too easy to guess. Use a few unrelated words or a longer phrase.',
  repetitive: 'That password repeats too few different characters.',
  email: 'The password should not contain your email address.',
}
