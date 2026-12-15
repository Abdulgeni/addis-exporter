// Every schema in the site imports zod from here. In the browser the page's security policy forbids eval, and zod's
// speed-up probes for it first, which the browser logs as a policy violation. Switching the speed-up off there keeps
// the console clean; on the server it stays on.
import { z } from 'zod'

if (typeof window !== 'undefined') z.config({ jitless: true })

export { z }
