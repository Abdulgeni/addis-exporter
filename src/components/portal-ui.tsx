import type { ReactNode } from 'react'

export function PortalSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="min-w-0 card-tex rounded-2xl border border-black/10 bg-white p-4 sm:p-6">
      <h2 id={id} className="text-2xl">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

export type PortalRow = { key: string; cells: ReactNode[] }

/**
 * Rows of facts. From `sm` up it is a table; on a phone the same rows become a list with the column name beside each
 * value, because a five-column table does not fit in 390 px. The hidden version is display:none, so assistive
 * technology reads only the one that is showing.
 */
export function PortalTable({ caption, head, rows }: { caption: string; head: string[]; rows: PortalRow[] }) {
  return (
    <>
      <table className="hidden w-full border-collapse text-left sm:table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="py-2 pr-3 align-bottom font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              {r.cells.map((c, i) => (
                <td key={head[i]} className={cellClass}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul aria-label={caption} className="grid gap-4 sm:hidden">
        {rows.map((r) => (
          <li key={r.key} className="border-t border-black/10 pt-3">
            <dl className="grid gap-1">
              {r.cells.map((c, i) => (
                <div key={head[i]} className="flex flex-wrap gap-x-3">
                  <dt className="min-w-24 font-medium">{head[i]}</dt>
                  <dd className="min-w-0 break-words">{c}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  )
}

export const cellClass = 'break-words border-t border-black/10 py-2 pr-3 align-top'
