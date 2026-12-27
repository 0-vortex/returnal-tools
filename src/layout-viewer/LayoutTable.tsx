import { type MouseEvent, type ReactNode, memo } from 'react'
import type { Column, Sort } from './filters'
import { Pic } from './symbols'

/** Rows drawn at first; 'Show more' adds as many again. A table of every layout is tens of thousands of cells. */
export const PAGE = 300

type Props<R> = {
  cols: Column<R>[]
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
export function LayoutTable<R extends { i: number }>({ cols, rows, limit, sort, empty, group, url, onSort, onMore }: Props<R>) {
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
          <td colSpan={cols.length}>
            {group.name(row)} <span>{`${n} layout${n === 1 ? '' : 's'}`}</span>
          </td>
        </tr>,
      )
      last = g
    }
    body.push(<TableRow key={row.i} row={row} cols={cols as Column<never>[]} url={url as (row: never) => string} />)
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {cols.map((c) => {
              const on = sort.key === c.key
              return (
                <th
                  key={c.key}
                  className={[c.text && 'text', on && 'sorted', c.pic && 'pic'].filter(Boolean).join(' ')}
                  title={c.title}
                  aria-sort={on ? (sort.dir > 0 ? 'ascending' : 'descending') : undefined}
                  onClick={() => onSort(c.key)}
                >
                  {c.pic && <Pic of={c.pic} size={14} />}
                  <span>{c.label}</span>
                  {on && (sort.dir > 0 ? ' ▲' : ' ▼')}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {body}
          {!rows.length && (
            <tr>
              <td className="text empty" colSpan={cols.length}>
                {empty}
              </td>
            </tr>
          )}
          {left > 0 && (
            <tr>
              <td className="text more" colSpan={cols.length}>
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
        return (
          <td key={c.key} className={cls || undefined}>
            {c.cell ? c.cell(r) : c.show(r)}
          </td>
        )
      })}
    </tr>
  )
})
