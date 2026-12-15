'use client'

import { useSyncExternalStore } from 'react'
import { type AddResult, addToBox, BOX_KEY, type BoxItem, parseBox, removeFromBox } from '@/lib/sample-box'

const EMPTY: BoxItem[] = []
let cache: { raw: string | null; box: BoxItem[] } = { raw: null, box: EMPTY }
const listeners = new Set<() => void>()

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(BOX_KEY)
  } catch {
    return null // storage can be blocked; the box then lives for this page view only
  }
}

function snapshot(): BoxItem[] {
  const raw = readRaw()
  if (raw !== cache.raw) cache = { raw, box: raw ? parseBox(raw) : EMPTY }
  return cache.box
}

function write(box: BoxItem[]) {
  const raw = box.length ? JSON.stringify(box) : null
  try {
    if (raw) window.localStorage.setItem(BOX_KEY, raw)
    else window.localStorage.removeItem(BOX_KEY)
  } catch {
    cache = { raw, box: box.length ? box : EMPTY }
  }
  for (const l of listeners) l()
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  window.addEventListener('storage', cb)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', cb)
  }
}

export const useSampleBox = () => useSyncExternalStore(subscribe, snapshot, () => EMPTY)

export function addItem(item: BoxItem): AddResult {
  const r = addToBox(snapshot(), item)
  if (r.ok) write(r.box)
  return r
}
export const removeItem = (lotId: string) => write(removeFromBox(snapshot(), lotId))
export const clearBox = () => write([])
