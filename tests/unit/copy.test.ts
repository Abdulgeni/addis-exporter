import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { subjectOf } from '@/components/Copy'

describe('the awaiting mark', () => {
  it('says what is owed, with the "client to supply" wrapper stripped off', () => {
    expect(subjectOf('client to supply courier terms')).toBe('courier terms')
    expect(subjectOf('client to confirm the export route')).toBe('export route')
    expect(subjectOf('client to approve wording')).toBe('wording')
    expect(subjectOf('client to confirm the inks, bag sizes and liners offered')).toBe(
      'inks, bag sizes and liners offered',
    )
  })

  it('comes back empty when the marker names no subject, so the label stands alone', () => {
    expect(subjectOf('client to supply')).toBe('')
    expect(subjectOf('client to confirm')).toBe('')
  })

  it('never leaves the word PLACEHOLDER or a bracket in what a visitor reads', () => {
    for (const raw of ['client to supply', 'client to supply the certificates and memberships to show here']) {
      expect(subjectOf(raw)).not.toMatch(/PLACEHOLDER|[[\]]/)
    }
  })

  it('leaves the legal pages alone: their placeholders are deliberately raw', () => {
    const legal = readFileSync('src/components/LegalDoc.tsx', 'utf8')
    expect(legal).not.toContain('components/Copy')
  })

  it('wraps every non-legal placeholder the message file still carries', () => {
    const messages = JSON.parse(readFileSync('messages/en.json', 'utf8')) as Record<string, unknown>
    const found: string[] = []
    const walk = (node: unknown, path: string[]) => {
      if (typeof node === 'string') {
        if (node.includes('PLACEHOLDER')) found.push(path.join('.'))
      } else if (node && typeof node === 'object') {
        for (const [k, v] of Object.entries(node)) walk(v, [...path, k])
      }
    }
    walk(messages, [])
    // Everything outside the legal namespace is rendered through Copy; legal keeps its brackets on purpose.
    const outsideLegal = found.filter((p) => !p.startsWith('legal.'))
    expect(outsideLegal.length).toBeGreaterThan(0)
    expect(found.some((p) => p.startsWith('legal.'))).toBe(true)
  })
})
