import type { ReactNode } from 'react'

// What the two lists share: columns, number filters, sorting, and their text in the page address.

type Value = number | string | null | undefined
export type Column<R> = {
  key: string
  label: string
  title: string
  text?: boolean
  pic?: string
  cls?: string | ((row: R) => string)
  noFilter?: boolean
  /** The least and the most room the column takes, in digits' widths. Longer text is cut, and whole in its tooltip. */
  narrowest?: number
  widest?: number
  get: (row: R) => Value
  show: (row: R) => string
  /** The cell, where it is more than its text. */
  cell?: (row: R) => ReactNode
}

export const OPS = {
  ge: { sign: '≥', ok: (v: number, x: number) => v >= x },
  le: { sign: '≤', ok: (v: number, x: number) => v <= x },
  eq: { sign: '=', ok: (v: number, x: number) => v === x },
}
export type Op = keyof typeof OPS
export type NumberFilter = { key: string; op: Op; v: number }
export type Sort = { key: string; dir: 1 | -1 }
/** Route steps or climb slots with a room picked: step index to room name. */
export type Steps = ReadonlyMap<number, string>

export const passes = <R,>(row: R, filters: NumberFilter[], column: Map<string, Column<R>>) =>
  filters.every((f) => {
    const v = column.get(f.key)?.get(row)
    return typeof v === 'number' && OPS[f.op].ok(v, f.v)
  })

/** Compares two rows by a column; rows without a value go last either way. */
export function compare<R>(col: Column<R>, dir: 1 | -1, a: R, b: R) {
  const x = col.get(a), y = col.get(b)
  const noX = x === null || x === undefined, noY = y === null || y === undefined
  if (noX !== noY) return noX ? 1 : -1
  if (noX) return 0
  return dir * (col.text ? String(x).localeCompare(String(y)) : Number(x) - Number(y))
}

export const words = (q: string) => q.toLowerCase().split(/\s+/).filter(Boolean)

export const filtersText = (filters: NumberFilter[]) => filters.map((f) => `${f.key}:${f.op}:${f.v}`).join(',')
export const parseFilters = (text: string | null, keys: Set<string>): NumberFilter[] =>
  (text || '')
    .split(',')
    .map((x) => x.split(':'))
    .filter(([key, op, v]) => keys.has(key) && Object.hasOwn(OPS, op ?? '') && !!v && Number.isFinite(Number(v)))
    .map(([key, op, v]) => ({ key, op: op as Op, v: Number(v) }))

export const inOrder = (steps: Steps) => [...steps].sort((a, b) => a[0] - b[0])
export const stepsText = (steps: Steps) => inOrder(steps).map(([i, name]) => `${i + 1}:${name}`).join(',')
export const parseSteps = (text: string | null, known: (name: string) => boolean): Steps =>
  new Map(
    (text || '')
      .split(',')
      .map((x): [number, string] => [Number(x.slice(0, x.indexOf(':'))) - 1, x.slice(x.indexOf(':') + 1)])
      .filter(([i, name]) => Number.isInteger(i) && i >= 0 && known(name)),
  )

export const sortText = (sort: Sort, usual: Sort) =>
  sort.key === usual.key && sort.dir === usual.dir ? '' : `${sort.dir < 0 ? '-' : ''}${sort.key}`
export function parseSort(text: string | null, keys: Set<string>, usual: Sort): Sort {
  const key = (text || '').replace(/^-/, '')
  return keys.has(key) ? { key, dir: text?.startsWith('-') ? -1 : 1 } : usual
}

export const withStep = (steps: Steps, i: number, name: string): Steps => {
  const next = new Map(steps)
  if (steps.get(i) === name) next.delete(i)
  else next.set(i, name)
  return next
}

/** A click on a category: that one alone, or all again; with Shift or Cmd it is added or removed. */
export function pickSet(picked: ReadonlySet<string>, key: string, more: boolean): ReadonlySet<string> {
  if (!more) return picked.size === 1 && picked.has(key) ? new Set() : new Set([key])
  const next = new Set(picked)
  if (!next.delete(key)) next.add(key)
  return next
}
