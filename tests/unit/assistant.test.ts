import { describe, expect, it } from 'vitest'
import en from '../../messages/en.json'
import { FALLBACK, INTENTS, intentById, matchIntent, QUICK } from '../../src/lib/assistant'
import { PAGES } from '../../src/lib/pages'

const ask = (q: string) => matchIntent(q)?.id ?? null

describe('assistant matching', () => {
  it.each([
    ['How many samples can I order?', 'samples'],
    ['do you ship by DHL', 'samples'],
    ['How much does it cost?', 'price'],
    ['what are your prices', 'price'],
    ['Can I visit the farm?', 'visits'],
    ['I want to travel for a cupping session', 'visits'],
    ['tell me about the Mill', 'local'],
    ['do you handle logistics', 'international'],
    ['what is Trace IQ', 'traceIq'],
    ['design a jute bag', 'jute'],
    ['where are your sites in Gera', 'sites'],
    ['phone number please', 'contact'],
    ['do you speak Amharic', 'languages'],
    ['recommend something fruity', 'taste'],
    ['are you organic certified', 'certs'],
    ['hello', 'hello'],
    ['when were you founded', 'about'],
  ])('%s -> %s', (q, id) => {
    expect(ask(q)).toBe(id)
  })

  it('does not answer with a greeting when the message is a real question', () => {
    expect(ask('hi, how much does a sample cost')).not.toBe('hello')
  })

  it('returns null for nonsense and empty input so the visitor is handed to the team', () => {
    expect(ask('')).toBeNull()
    expect(ask('   ')).toBeNull()
    expect(ask('zzzz qqqq')).toBeNull()
    expect(ask('what is the weather tomorrow')).toBeNull()
  })

  it('matches whole words only', () => {
    expect(ask('highlights')).toBeNull() // "hi" must not match inside another word
  })
})

describe('assistant content', () => {
  const answers = en.assistant.a as Record<string, string>
  const links = en.assistant.links as Record<string, string>
  const pagePaths = new Set(PAGES.map((p) => p.path))

  it('has an answer for every intent and the fallback', () => {
    for (const i of [...INTENTS, FALLBACK]) expect(answers[i.id], i.id).toBeTruthy()
  })

  it('has a button label for every quick question and a real intent behind it', () => {
    for (const q of QUICK) {
      expect((en.assistant.chips as Record<string, string>)[q.chip], q.chip).toBeTruthy()
      expect(intentById(q.id).id).toBe(q.id)
    }
  })

  it('links only to pages that exist, with a label for each', () => {
    for (const i of [...INTENTS, FALLBACK])
      for (const a of i.actions)
        if (a.kind === 'page') {
          expect(pagePaths.has(a.href), `${i.id}: ${a.href}`).toBe(true)
          expect(links[a.label], `${i.id}: ${a.label}`).toBeTruthy()
        }
  })

  it('never states a price or currency amount', () => {
    for (const [id, text] of Object.entries(answers)) expect(text, id).not.toMatch(/[$€£]|\bUSD\b|\bETB\b|\d\s?birr/i)
  })

  it('keeps the sample cap and the DHL placeholder in line with the site rules', () => {
    expect(answers.samples).toContain('5 samples')
    expect(answers.samples).toContain('PLACEHOLDER')
  })
})
