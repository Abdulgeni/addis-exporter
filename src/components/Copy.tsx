import type { ReactNode } from 'react'

// Some sentences on the site are still waiting on an answer from Addis Exporter. They are written in the message
// files as [PLACEHOLDER - client to supply X], which is how the team tracks them, but a visitor should not read a
// raw bracket and conclude the page is broken. Copy renders each one as a small marked phrase that says plainly
// who the sentence is waiting on, and leaves the rest of the text alone.
//
// The legal pages are deliberately NOT wrapped in this: a draft privacy notice should look like a draft.

const MARKER = /\[PLACEHOLDER\s*(?:\u2014|-)\s*([^\]]+)\]/g

// "client to supply courier terms" -> "courier terms". The marker names who owes the answer in the same breath as
// what is owed; the component says who, so the phrase only has to say what.
export const subjectOf = (raw: string) =>
  raw
    .trim()
    .replace(/^the\s+/i, '')
    .replace(/^client(?:'s)?\s+/i, '')
    .replace(/^legal counsel\s+/i, '')
    .replace(/^to\s+/i, '')
    .replace(/^(?:review and approve|supply|confirm|approve|provide|name|set|state)\b\s*/i, '')
    .replace(/^the\s+/i, '')
    .trim()

export function Copy({ children }: { children: string }) {
  const out: ReactNode[] = []
  let last = 0
  let m: RegExpExecArray | null
  MARKER.lastIndex = 0
  // biome-ignore lint/suspicious/noAssignInExpressions: the exec-in-condition loop is the documented way to walk a global regex.
  while ((m = MARKER.exec(children)) !== null) {
    if (m.index > last) out.push(children.slice(last, m.index))
    out.push(
      <span className="awaiting" key={`${m.index}-${m[1]}`}>
        {subjectOf(m[1]) ? `Awaiting from Addis Exporter: ${subjectOf(m[1])}` : 'Awaiting from Addis Exporter'}
      </span>,
    )
    last = m.index + m[0].length
  }
  if (!out.length) return children
  if (last < children.length) out.push(children.slice(last))
  return out
}
