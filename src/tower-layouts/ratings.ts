import { useCallback, useEffect, useRef, useState } from 'react'
import { storage, storedJson } from '~/layout-viewer/browser'
import { fmt, nick } from '~/layout-viewer/rooms'

// The runners' ratings live in this browser only (localStorage); they leave it as text, copied for Discord.
// Older visits stored them under this key on the same origin: keep it.
const KEY = 'srv-tower-ratings'

/** 'x' is excluded: layouts with that room on the climb are hidden. */
export type Rating = '' | 'fast' | 'slow' | 'x'
export type LayoutMark = 'pick' | 'reject'
export type Ratings = {
  rooms: Record<string, Rating>
  types: Record<string, Rating>
  marks: Record<string, LayoutMark>
  notes: Record<string, string>
}
export const RATINGS: { value: Rating; says: string; sign: string }[] = [
  { value: '', says: 'unrated', sign: '–' },
  { value: 'fast', says: 'fast', sign: 'fast' },
  { value: 'slow', says: 'slow', sign: 'slow' },
  { value: 'x', says: 'exclude', sign: '✕' },
]
export const RATED_AS: Record<Rating, string> = { '': '', fast: 'fast', slow: 'slow', x: 'excluded' }
const WEIGHT: Record<Rating, number> = { '': 0, fast: -1, slow: 1, x: 0 }

export const PHASE_LABEL: Record<string, string> = { p1: 'phase 1', p2: 'phase 2', p3: 'phase 3 and later' }
export const short = (name: string) => nick(name) || name.replace(/^TT_/, '')

const none = (): Ratings => ({ rooms: {}, types: {}, marks: {}, notes: {} })
const load = (): Ratings => ({ ...none(), ...storedJson<Ratings>(KEY) })

/** The ratings, and a way to change them; another tab's changes show here too. */
export function useRatings() {
  const [ratings, setRatings] = useState(load)
  const now = useRef(ratings)
  useEffect(() => {
    const follow = (e: StorageEvent) => {
      if (e.key !== KEY && e.key !== null) return
      now.current = load()
      setRatings(now.current)
    }
    window.addEventListener('storage', follow)
    return () => window.removeEventListener('storage', follow)
  }, [])
  const change = useCallback((to: (r: Ratings) => Ratings) => {
    now.current = to(now.current)
    storage.set(KEY, JSON.stringify(now.current))
    setRatings(now.current)
  }, [])
  /** Rates a room, a type, a layout or notes one; an empty value takes the entry out. */
  const set = useCallback(
    <K extends keyof Ratings>(what: K, name: string, value: Ratings[K][string] | '') =>
      change((r) => {
        const next = { ...r[what] } as Record<string, string>
        if (value) next[name] = value
        else delete next[name]
        return { ...r, [what]: next }
      }),
    [change],
  )
  return { ratings, set, change }
}

/** A room's rating: its own, else its type's. */
export const roomRating = (r: Ratings, name: string, type: string): Rating => r.rooms[name] || r.types[type] || ''
export const layoutKey = (file: string, index: number) => `${file}#${index}`
export const signed = (n: number) => `${n > 0 ? '+' : ''}${n}`

/** A climb's score from its rooms: fast −1, slow +1 each (lower is better); null when one is excluded. */
export function scoreOf(r: Ratings, names: string[], types: string[]) {
  let score = 0
  for (let k = 0; k < names.length; k++) {
    const rating = roomRating(r, names[k], types[k])
    if (rating === 'x') return null
    score += WEIGHT[rating]
  }
  return score
}

/** The ratings as text to paste in Discord, and back. */
export function ratingsText(r: Ratings) {
  const having = (of: Record<string, string>, value: string) => Object.keys(of).filter((k) => of[k] === value).sort()
  const lines: string[] = []
  for (const rating of ['x', 'slow', 'fast'] as const) {
    const types = having(r.types, rating), rooms = having(r.rooms, rating)
    if (types.length) lines.push(`types ${RATED_AS[rating]}: ${types.join(', ')}`)
    if (rooms.length) lines.push(`rooms ${RATED_AS[rating]}: ${rooms.join(', ')}`)
  }
  for (const mark of ['pick', 'reject'] as const) {
    const keys = having(r.marks, mark)
    if (keys.length) lines.push(`${mark}s: ${keys.join(', ')}`)
  }
  for (const [k, note] of Object.entries(r.notes)) if (note) lines.push(`note ${k}: ${note}`)
  return [`Tower ratings (Returnal layout viewer, ${new Date().toLocaleDateString('en-CA')})`, ...(lines.length ? lines : ['(no ratings yet)'])].join('\n')
}
export function parseRatings(text: string): Ratings {
  const r = none()
  const rated: Record<string, Rating> = { excluded: 'x', slow: 'slow', fast: 'fast' }
  const split = (list: string) => list.split(',').map((x) => x.trim()).filter(Boolean)
  for (const line of text.split(/\r?\n/)) {
    const rooms = line.match(/^\s*(types|rooms) (excluded|slow|fast):\s*(.+)$/i)
    const marks = line.match(/^\s*(picks|rejects):\s*(.+)$/i)
    const note = line.match(/^\s*note ([^:]+#\d+):\s*(.+)$/i)
    if (rooms) for (const n of split(rooms[3])) r[rooms[1].toLowerCase() as 'types' | 'rooms'][n] = rated[rooms[2].toLowerCase()]
    else if (marks) for (const k of split(marks[2])) r.marks[k] = marks[1].toLowerCase() === 'picks' ? 'pick' : 'reject'
    else if (note) r.notes[note[1].trim()] = note[2].trim()
  }
  return r
}
/** Adds imported ratings: what was imported wins where both rate the same thing. */
export const mergeRatings = (r: Ratings, add: Ratings): Ratings => ({
  rooms: { ...r.rooms, ...add.rooms },
  types: { ...r.types, ...add.types },
  marks: { ...r.marks, ...add.marks },
  notes: { ...r.notes, ...add.notes },
})

export type Described = {
  phase: string
  seed: number
  index: number
  gameFile: string
  folder: string
  variant: string
  templates: string
  names: string[]
  climb: number[]
  side: number[]
  metres: number
  counts: string
  score: number | null
  mark: string
  note: string
  url: string
}
/** A layout as a Discord message: what a runner sees, then the data we need to find and force it again. */
export function layoutText(d: Described) {
  const extra = (x: string) => (x ? ` · ${x}` : '')
  const side = d.side.map((k) => `${k}:${short(d.names[k])}`).join(', ')
  return [
    `Tower ${PHASE_LABEL[d.phase] ?? d.phase} · seed ${d.seed}${d.score === null ? '' : ` · rating ${signed(d.score)}`}${extra(d.mark)}${extra(d.note)}`,
    `${d.climb.length} rooms, ${fmt(d.metres)} m up: ${d.climb.map((k) => short(d.names[k])).join(' › ')}`,
    `data: ${d.phase} folder ${d.folder} variant ${d.variant} (${d.templates}) · file ${d.gameFile} #${d.index} · climb rooms ${d.climb.join(',')}${extra(side && `side rooms ${side}`)}${extra(d.counts)}`,
    d.url,
  ].join('\n')
}
