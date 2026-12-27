import { type MouseEvent, type ReactNode, memo } from 'react'
import type { Column, Sort } from './filters'
import { Pic } from './symbols'

/** Rows drawn at first; 'Show more' adds as many again. A table of every layout is tens of thousands of cells. */
export const PAGE = 300

/** A text's width in digits' widths, a little over: the typeface's narrow and wide letters, and the rest. */
const widthOf = (text: string) => {
  let width = 0
  for (const c of text) width += 'ijlI .,:f()'.includes(c) ? 0.5 : 'mwMW'.includes(c) ? 1.35 : 0.9
  return width
}
/** Each column's width, from its heading and everything the whole list can put in it. Worked out once per list: no tab,
 * filter or sorting moves a heading. */
export function columnWidths<R>(cols: Column<R>[], rows: R[]) {
  return cols.map((c) => {
    // the heading is one line: its icon, its name, and room for the arrow
    const heading = widthOf(c.label) + 1.7 + (c.pic ? 2.2 : 0)
    // numbers line up digit under digit, so their length is their width
    const longest = rows.reduce((most, r) => Math.max(most, c.text ? widthOf(c.show(r)) : c.show(r).length), 0)
    return Math.max(heading, Math.min(longest, c.widest ?? longest), c.narrowest ?? 0)
  })
}

type Props<R> = {
  /** What the table lists, for screen readers. */
  label: string
  cols: Column<R>[]
  widths: number[]
  rows: R[]
  limit: number
  sort: Sort
  empty: string
  /** The row's group, when the table shows groups: rows come sorted by it. */
  group?: { of: (row: R) => number; name: (row: R) => string }
  url: (row: R) => string
  onSort: (key: string) => void
  onMore: () => void
}

/** The list itself: a click on a row opens its map in a new tab. */
export function LayoutTable<R extends { i: number }>({ label, cols, widths, rows, limit, sort, empty, group, url, onSort, onMore }: Props<R>) {
  const shown = rows.slice(0, limit)
  const left = rows.length - shown.length
  const sizes = new Map<number, number>()
  if (group) for (const r of rows) sizes.set(group.of(r), (sizes.get(group.of(r)) ?? 0) + 1)

  const body: ReactNode[] = []
  let last: number | null = null
  for (const row of shown) {
    const g = group ? group.of(row) : null
    if (group && g !== null && g !== last) {
      const n = sizes.get(g) ?? 0
      body.push(
        <tr key={`g${g}`} className="group">
          <th colSpan={cols.length + 1} scope="colgroup">
            {group.name(row)} <span>{`${n} layout${n === 1 ? '' : 's'}`}</span>
          </th>
        </tr>,
      )
      last = g
    }
    body.push(<TableRow key={row.i} row={row} cols={cols as Column<never>[]} url={url as (row: never) => string} />)
  }

  return (
    <div className="table-wrap">
      <table aria-label={label} style={{ width: `max(100%, calc(${widths.reduce((a, b) => a + b, 0)}ch + ${widths.length * 16}px))` }}>
        <colgroup>
          {cols.map((c, k) => (
            <col key={c.key} style={{ width: `calc(${widths[k]}ch + 16px)` }} />
          ))}
          {/* what a wide window leaves over goes here, so the columns stay as close as in a narrow one */}
          <col />
        </colgroup>
        <thead>
          <tr>
            {cols.map((c) => {
              const on = sort.key === c.key
              return (
                <th key={c.key} scope="col" className={[c.text && 'text', on && 'sorted'].filter(Boolean).join(' ')} aria-sort={on ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}>
                  <button type="button" title={c.title} onClick={() => onSort(c.key)}>
                    <span className="heading">
                      <span>{c.label}</span>
                      {c.pic && <Pic of={c.pic} size={14} />}
                      {/* its place is kept in every heading, so sorting moves nothing */}
                      <span className="arrow" aria-hidden="true">
                        {on && sort.dir < 0 ? '▼' : '▲'}
                      </span>
                    </span>
                  </button>
                </th>
              )
            })}
            <td />
          </tr>
        </thead>
        <tbody>
          {body}
          {!rows.length && (
            <tr>
              <td className="text empty" colSpan={cols.length + 1}>
                {empty}
              </td>
            </tr>
          )}
          {left > 0 && (
            <tr>
              <td className="text more" colSpan={cols.length + 1}>
                <button type="button" onClick={onMore}>{`Show ${Math.min(PAGE, left)} more of ${left.toLocaleString('en-GB')}`}</button>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

/** One layout. Drawn again only when its columns change, so sorting and filtering stay quick. */
const TableRow = memo(function TableRow({ row, cols, url }: { row: { i: number }; cols: Column<never>[]; url: (row: never) => string }) {
  const r = row as never
  const open = (e: MouseEvent) => {
    // links and buttons in the row do their own thing, and selecting text isn't a click
    if ((e.target as Element).closest('a, button') || String(window.getSelection())) return
    window.open(url(r), '_blank', 'noopener')
  }
  return (
    <tr className="layout" onClick={open} onAuxClick={(e) => e.button === 1 && open(e)}>
      {cols.map((c) => {
        const own = typeof c.cls === 'function' ? c.cls(r) : c.cls
        const cls = [c.text && 'text', own, !c.text && c.get(r) === 0 && 'zero'].filter(Boolean).join(' ')
        const text = c.show(r)
        return (
          <td key={c.key} className={cls || undefined} title={c.widest && widthOf(text) > c.widest ? text : undefined}>
            {c.cell ? c.cell(r) : text}
          </td>
        )
      })}
      <td />
    </tr>
  )
})
