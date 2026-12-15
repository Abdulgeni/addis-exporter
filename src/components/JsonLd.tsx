import { type JsonLd as Data, ldString } from '@/lib/seo'

/** Structured data for search engines. The content is built from our own data and escaped by ldString. */
export function JsonLd({ data }: { data: Data | Data[] }) {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: the only way to emit a JSON-LD script; ldString escapes it
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldString(data) }} />
}
