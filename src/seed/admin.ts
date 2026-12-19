import { createInterface } from 'node:readline'
import { getPayload } from 'payload'
import { PASSWORD_MESSAGES, passwordProblem } from '../lib/password-policy'
import config from '../payload.config'

// Creates the first staff account, so nobody else can claim it.
//
//   pnpm seed:admin
//
// Payload gives the very first account the admin role, which means an /admin page with no accounts yet hands
// the site to whoever opens it. Run this once against each database that is reachable from the internet.
// The password is typed at the prompt and never echoed, so it stays out of the command and out of the shell
// history. ADMIN_EMAIL overrides the address; the password may also come from ADMIN_PASSWORD when a script
// has no terminal to type into.

const EMAIL = process.env.ADMIN_EMAIL ?? 'admin@addisexporter.com'

const askHidden = (question: string): Promise<string> =>
  new Promise((resolve) => {
    // Turn the terminal's own echo off before anything can be typed, so a fast paste cannot appear on screen
    // in the moment before readline takes the keyboard over.
    const tty = process.stdin as NodeJS.ReadStream & { setRawMode?: (on: boolean) => void }
    const wasRaw = tty.isTTY === true && tty.isRaw === true
    if (tty.isTTY) tty.setRawMode?.(true)
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    // Echo nothing while the password is typed: the prompt is written once, the characters never are.
    let shown = false
    const asMutable = rl as unknown as { _writeToOutput: (s: string) => void }
    asMutable._writeToOutput = (s: string) => {
      if (shown) return
      shown = true
      process.stdout.write(s)
    }
    rl.question(question, (answer) => {
      rl.close()
      if (tty.isTTY && !wasRaw) tty.setRawMode?.(false)
      process.stdout.write('\n')
      resolve(answer)
    })
  })

const payload = await getPayload({ config })

try {
  const existing = await payload.find({
    collection: 'users',
    where: { email: { equals: EMAIL } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (existing.docs.length) {
    console.log(`already there: ${EMAIL} exists. Nothing was changed.`)
    console.log('Forgotten the password? Use "Forgot password" on /admin, or change it in /admin as another admin.')
    process.exit(0)
  }

  const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
  if (totalDocs > 0) {
    console.log(`There are already ${totalDocs} account(s) in this database, so /admin cannot be claimed.`)
    console.log(`Add ${EMAIL} from /admin instead, where the role can be set deliberately.`)
    process.exit(0)
  }

  const fromEnv = process.env.ADMIN_PASSWORD
  if (fromEnv) {
    console.log('Using ADMIN_PASSWORD. Typing it at the prompt instead keeps it out of the environment.')
  }
  const password = fromEnv ?? (await askHidden(`Password for ${EMAIL} (it will not be shown): `))
  const problem = passwordProblem(password, EMAIL)
  if (problem) {
    console.error(`That password will not do: ${PASSWORD_MESSAGES[problem]}`)
    process.exit(1)
  }

  await payload.create({
    collection: 'users',
    data: { email: EMAIL, password, name: 'Addis Exporter staff', role: 'admin' },
    depth: 0,
    overrideAccess: true,
  })
  console.log(`\nadmin account created: ${EMAIL}`)
  console.log('Sign in at /admin. Change the name, and add the real staff accounts, from there.')
  console.log('The password was not echoed back and is not in your shell history.')
} catch (e) {
  console.error(`seed:admin: ${e instanceof Error ? e.message : String(e)}`)
  process.exit(1)
}
process.exit(0)
