import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'

// Next.js 16 "proxy" (formerly middleware): adds the locale prefix to every public URL.
export default createMiddleware(routing)

export const config = {
  matcher: ['/((?!api|admin|_next|_vercel|brand|media|og|.*\\..*).*)'],
}
