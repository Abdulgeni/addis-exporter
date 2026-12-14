import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'
import en from '../../messages/en.json'
import { routing } from './routing'

type Tree = { [key: string]: string | Tree }

// Untranslated strings fall back to English (client decision 5).
function withFallback(base: Tree, over: Tree): Tree {
  const out: Tree = { ...base }
  for (const [k, v] of Object.entries(over)) {
    const b = base[k]
    out[k] = typeof v === 'object' && typeof b === 'object' ? withFallback(b, v) : v
  }
  return out
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale
  if (locale === 'en') return { locale, messages: en }
  const own = (await import(`../../messages/${locale}.json`)).default as Tree
  return { locale, messages: withFallback(en as Tree, own) }
})
