import file from './data/cost.json'

// The record of what the sessions cost: one row per day, session, category, model and rate. The /returnal-cost skill
// writes it; days before its last update keep the cost they were counted at. Everything on the page is added up from it.

/** input, cache write (short), cache write (long), cache read, output */
type Tokens = [number, number, number, number, number]
export type Rate = 'standard' | 'long' | 'fast' | 'fast long'
type Row = [day: string, session: string, category: string, model: string, rate: Rate, ...Tokens, cost: number | null]

type CostFile = {
  updated: string
  /** In the order of their colours: a new tool goes last. */
  tools: string[]
  /** Dollars of Claude Code's background calls, which its transcripts leave out. */
  background: number
  prices: {
    checked: string
    sources: Record<string, string>
    /** Dollars per million tokens, in the order of `Tokens`. */
    used: Record<string, Partial<Record<Rate, (number | null)[]>>>
    /** The prompt size above which the long rate applies. */
    over: Record<string, number>
    /** Models without a published price, and the model whose price stands in. */
    estimates: Record<string, string>
  }
  sessions: Record<string, { tool: string; title?: string }>
  rows: Row[]
}

const data = file as unknown as CostFile
export const { updated, tools, background, prices, sessions } = data

export type Sum = { cost: number; byTool: number[]; kinds: Tokens; sessions: Set<string>; first: string; last: string; unpriced: boolean }

function sum(rows: Row[]): Sum {
  const s: Sum = { cost: 0, byTool: tools.map(() => 0), kinds: [0, 0, 0, 0, 0], sessions: new Set(), first: '9', last: '', unpriced: false }
  for (const [day, session, , , , ...rest] of rows) {
    const cost = rest[5]
    if (cost === null) s.unpriced = true
    s.cost += cost ?? 0
    s.byTool[tools.indexOf(sessions[session].tool)] += cost ?? 0
    for (let i = 0; i < 5; i++) s.kinds[i] += rest[i] as number
    s.sessions.add(session)
    if (day < s.first) s.first = day
    if (day > s.last) s.last = day
  }
  return s
}

/** The rows added up by what `key` says, the most expensive first. */
function by(key: (row: Row) => string): [string, Sum][] {
  const groups = new Map<string, Row[]>()
  for (const row of data.rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), row])
  return [...groups].map(([k, rows]): [string, Sum] => [k, sum(rows)]).sort((a, b) => b[1].cost - a[1].cost)
}

export const total = sum(data.rows)
export const byTool = new Map(by((r) => sessions[r[1]].tool))
export const byCategory = by((r) => r[2])
export const byModel = by((r) => r[3]).map(([model, s]) => ({ model, tool: sessions[[...s.sessions][0]].tool, ...s }))
export const topSessions = by((r) => r[1])
  .slice(0, 10)
  .map(([id, s]) => ({
    id,
    ...sessions[id],
    ...s,
    categories: [...new Set(data.rows.filter((r) => r[1] === id).map((r) => r[2]))],
  }))

/** Days as the file has them, read at noon so no time zone moves them. */
const at = (day: string) => new Date(`${day}T12:00:00Z`)
const say = (d: Date, options: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-GB', { timeZone: 'UTC', ...options })
export const shortDay = (day: string) => say(at(day), { day: 'numeric', month: 'short' })
export const longDay = (day: string) => say(at(day), { day: 'numeric', month: 'long', year: 'numeric' })

export type Period = { key: string; name: string; long: string; byTool: number[]; cost: number }
/** Every day or week from the first to the last, quiet ones included. */
export function periods(unit: 'day' | 'week'): Period[] {
  const days = new Map(by((r) => r[0]))
  const out = new Map<string, Period>()
  for (const d = at(total.first); d <= at(total.last); d.setUTCDate(d.getUTCDate() + 1)) {
    const start = new Date(d)
    if (unit === 'week') start.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
    const key = start.toISOString().slice(0, 10)
    const long = unit === 'week' ? `Week of ${say(start, { day: 'numeric', month: 'long' })}` : say(start, { weekday: 'long', day: 'numeric', month: 'long' })
    const period = out.get(key) ?? { key, name: shortDay(key), long, byTool: tools.map(() => 0), cost: 0 }
    days.get(d.toISOString().slice(0, 10))?.byTool.forEach((c, i) => {
      period.byTool[i] += c
      period.cost += c
    })
    out.set(key, period)
  }
  return [...out.values()]
}

/** Whole dollars from $100 up, cents below. */
export const money = (v: number) => {
  const digits = Math.abs(v) >= 99.995 ? 0 : 2
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
}
const UNITS: [number, string][] = [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']]
export const count = (n: number) => {
  const [size, unit] = UNITS.find(([s]) => n >= s) ?? [1, '']
  return size === 1 ? String(n) : `${(n / size).toFixed(1)}${unit}`
}
export const tokensOf = (s: Sum) => s.kinds.reduce((a, b) => a + b, 0)
