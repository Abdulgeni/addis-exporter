import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'
import en from '../../messages/en.json'
import { routing } from './routing'

type Json = string | Json[] | Tree
type Tree = { [key: string]: Json }
const isTree = (v: Json | undefined): v is Tree => typeof v === 'object' && v !== null && !Array.isArray(v)

// Untranslated strings fall back to English (client decision 5).
function withFallback(base: Tree, over: Tree): Tree {
  const out: Tree = { ...base }
  for (const [k, v] of Object.entries(over)) {
    const b = base[k]
    // Objects merge key by key; a translated list (for example page sections) replaces the English list as a whole.
    out[k] = isTree(v) && isTree(b) ? withFallback(b, v) : v
  }
  return out
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale
  if (locale === 'en') return { locale, messages: en }
  const own = (await import(`../../messages/${locale}.json`)).default as Tree
  return { locale, messages: withFallback(en as unknown as Tree, own) }
})
