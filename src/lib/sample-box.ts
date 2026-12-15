import { SAMPLE_CAP } from './constants'

/** What the browser remembers about a box. Only public facts; the server re-checks every lot on submit. */
export type BoxItem = { lotId: string; name: string; process: string }
export const BOX_KEY = 'addis-sample-box-v1'

export function parseBox(json: string | null): BoxItem[] {
  if (!json) return []
  try {
    const v = JSON.parse(json)
    if (!Array.isArray(v)) return []
    const seen = new Set<string>()
    const out: BoxItem[] = []
    for (const i of v) {
      if (typeof i?.lotId !== 'string' || !/^[A-Za-z0-9-]{3,40}$/.test(i.lotId) || seen.has(i.lotId)) continue
      seen.add(i.lotId)
      out.push({
        lotId: i.lotId,
        name: String(i.name ?? '').slice(0, 80),
        process: String(i.process ?? '').slice(0, 40),
      })
      if (out.length === SAMPLE_CAP) break
    }
    return out
  } catch {
    return []
  }
}

export type AddResult = { box: BoxItem[]; ok: boolean; reason?: 'full' | 'duplicate' }

export function addToBox(box: BoxItem[], item: BoxItem): AddResult {
  if (box.some((b) => b.lotId === item.lotId)) return { box, ok: false, reason: 'duplicate' }
  if (box.length >= SAMPLE_CAP) return { box, ok: false, reason: 'full' }
  return { box: [...box, item], ok: true }
}

export const removeFromBox = (box: BoxItem[], lotId: string) => box.filter((b) => b.lotId !== lotId)
