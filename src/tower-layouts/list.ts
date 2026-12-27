import { loadOnce } from '~/layout-viewer/browser'
import {
  type Column,
  type NumberFilter,
  type Sort,
  type Steps,
  compare,
  filtersText,
  parseFilters,
  parseSort,
  parseSteps,
  passes,
  sortText,
  stepsText,
  words,
} from '~/layout-viewer/filters'
import { COUNT_LABEL, type Shape, fmt, nick } from '~/layout-viewer/rooms'
import listUrl from './data/list.json?url'
import { mapUrl } from './links'
import { type LayoutMark, PHASE_LABEL, type Ratings, layoutKey, roomRating, scoreOf, signed } from './ratings'

// The Tower list: every layout, lined up slot by slot, its filters and their text in the address.
// A phase's climbs share one skeleton of slots: some always hold the same room, the others draw from a pool. The game's
// folders and templates aren't filters: the slots show what they change (the Climax room is the midpoint template, the
// SuperWeapon_00 room is folder 00, the starter and reward rooms are phase 3's starter and variety).

type RawLayout = {
  p: string // phase
  ch: number // file
  s: number // seed
  i: number // index in the file
  rt: number[] // the climb's rooms
  sd: number[] // side rooms
  k: number[] // key numbers, named by the list's k
  cr: number[] // counts on the climb, named by the list's counts
}
export type Room = { n: string; t: string; lk?: string; sh: Shape | null }
type File = { key: string; p: string; st: string; v: string; t: string; f: string }
type Phase = { key: string; name: string }
type RawList = { phases: Phase[]; chunks: File[]; layouts: RawLayout[]; counts: string[]; k: string[]; rooms: Room[] }

export type TowerRow = {
  i: number
  seed: number
  phase: string
  folder: string
  url: string
  /** Its key in the marks and notes. */
  key: string
  names: string[]
  types: string[]
  /** The room in each slot of the phase's climb; GAP where this climb leaves a slot off. */
  slots: string[]
  text: string
  k: number[]
  cr: number[]
}
export type TowerList = {
  phases: Phase[]
  rooms: Map<string, Room>
  rows: TowerRow[]
  keyAt: Record<string, number>
  countAt: Record<string, number>
}

/** A slot this climb leaves off: phase 3's RoomAB starter forks there. */
export const GAP = '-'

// A folder's two digits are profile flags. The first is the Tower's stage flag, which the SuperWeapon room's orb sets
// when shot: the first visit's orb for phase 1 (TTPersistentStage1), the third visit's for phases 2 and 3
// (TTPersistentStage2). With it a phase loads folder 10, without it folder 00, which has the SuperWeapon room at one
// slot. The orb can be left unshot (the user), so a save can stay on 00 in any phase. The second digit, TT_Trailer_Run,
// only a developer loadout sets: its short climbs (folders 01 and 11) aren't listed.
const isShort = (folder: string) => folder[1] === '1'
export type Orb = '' | 'no'
export const ORBS: { key: Orb; folder: string; label: string; title: string }[] = [
  {
    key: '',
    folder: '10',
    label: 'shot',
    title:
      "The climbs a save loads once the SuperWeapon room's orb is shot: for phase 1 the first visit's orb, for phases 2 and 3 the third visit's. The room is gone then, a reward or health room in its slot (folder 10).",
  },
  {
    key: 'no',
    folder: '00',
    label: 'not shot',
    title:
      'The climbs a save loads until that orb is shot: every one has the SuperWeapon room at one slot (folder 00). The room can be left without shooting its orb, so a save can stay on these.',
  },
]
export const folderOf = (orb: Orb) => (orb === 'no' ? '00' : '10')
/** Room types every climb has: no use rating them. */
export const ALWAYS = new Set(['Bottom', 'StartMid', 'Boss', 'SpecialLevelBlocker', ''])

/** Lines up one phase's climbs. A climb one room short (phase 3's RoomAB starter, whose fork leaves the next slot off
 * the climb) gets a gap where its room types fit the others' best; on a tie, the later gap. */
function alignSlots(climbs: { names: string[]; types: string[] }[]): string[][] {
  const lengths = new Map<number, number>()
  for (const c of climbs) lengths.set(c.names.length, (lengths.get(c.names.length) ?? 0) + 1)
  const usual = [...lengths].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
  const slotTypes = Array.from({ length: usual }, () => new Set<string>())
  for (const c of climbs) if (c.names.length === usual) c.types.forEach((t, k) => slotTypes[k].add(t))
  const gaps = new Map<string, number>()
  const gapOf = (types: string[]) => {
    let best = -1, at = 1
    for (let gap = 1; gap < usual - 1; gap++) {
      const fits = slotTypes.filter((had, k) => k !== gap && had.has(types[k < gap ? k : k - 1])).length
      if (fits >= best) [best, at] = [fits, gap]
    }
    return at
  }
  return climbs.map(({ names, types }) => {
    if (names.length !== usual - 1) return names
    const like = types.join(',')
    const at = gaps.get(like) ?? gapOf(types)
    gaps.set(like, at)
    return [...names.slice(0, at), GAP, ...names.slice(at)]
  })
}

const places = (names: string[]) => Object.fromEntries(names.map((n, i) => [n, i]))
let ready: Promise<TowerList> | undefined
export function loadTowerList(): Promise<TowerList> {
  ready ??= loadOnce<RawList>(listUrl).then((raw) => {
    const rows = raw.layouts
      .filter((l) => !isShort(raw.chunks[l.ch].st))
      .map((l, i): TowerRow => {
        const file = raw.chunks[l.ch]
        const names = l.rt.map((id) => raw.rooms[id].n)
        const side = l.sd.map((id) => raw.rooms[id].n)
        return {
          i,
          seed: l.s,
          phase: l.p,
          folder: file.st,
          url: mapUrl(file.key, l.i),
          key: layoutKey(file.key, l.i),
          names,
          types: l.rt.map((id) => raw.rooms[id].t),
          slots: names,
          text: [String(l.s), PHASE_LABEL[l.p], `folder ${file.st}`, file.v, file.t, ...names, ...names.map(nick), ...side].join(' ').toLowerCase(),
          k: l.k,
          cr: l.cr,
        }
      })
    for (const phase of raw.phases) {
      const climbs = rows.filter((l) => l.phase === phase.key)
      alignSlots(climbs).forEach((slots, k) => (climbs[k].slots = slots))
    }
    return { phases: raw.phases, rooms: new Map(raw.rooms.map((r) => [r.n, r])), rows, keyAt: places(raw.k), countAt: places(raw.counts) }
  })
  ready.catch(() => (ready = undefined))
  return ready
}

// ---- ratings applied to the rows
export type Scores = { score: number | null; rated: boolean }[]
export const rate = (list: TowerList, r: Ratings): Scores =>
  list.rows.map((l) => ({ score: scoreOf(r, l.names, l.types), rated: l.names.some((n, k) => roomRating(r, n, l.types[k])) }))

// ---- columns
const COUNTED: Record<string, string> = {
  healing: 'Silphium',
  maxhealth: 'Resin',
  obolites: 'Obolites',
  calibrators: 'Calibr.',
  consumables: 'Consum.',
  chests: 'Chests',
  elites: 'Elites',
  malignant: 'Malignant',
  parasites: 'Parasites',
  artifacts: 'Artifacts',
  weapons: 'Weapons',
}
export const MOST_FIRST = new Set(Object.keys(COUNTED).filter((k) => k !== 'elites' && k !== 'malignant'))
/** Shown whatever the list holds; the other columns only if they vary somewhere in it. */
export const ALWAYS_SHOWN = new Set(['s', 'mark', 'rating'])

export function towerColumns(list: TowerList, scores: Scores, marks: Ratings['marks']): Column<TowerRow>[] {
  const count = (name: string) => (l: TowerRow) => l.cr[list.countAt[name]]
  const numbers = (key: string, label: string, title: string, get: (l: TowerRow) => number): Column<TowerRow> => ({ key, label, title, get, show: (l) => fmt(get(l)) })
  const markOf = (l: TowerRow): LayoutMark | '' => marks[l.key] ?? ''
  return [
    { key: 's', label: 'Seed', title: 'Seed on the climb', cls: 'seed', noFilter: true, get: (l) => l.seed, show: (l) => String(l.seed) },
    { key: 'mark', label: 'Mark', title: 'your mark: click to cycle pick, reject, none', text: true, noFilter: true, narrowest: 9, cls: (l) => `mark m-${markOf(l) || 'none'}`, get: (l) => markOf(l) || null, show: markOf },
    { key: 'phase', label: 'Phase', title: 'The climb\'s phase; 3+ is used for every phase from 3 on', text: true, get: (l) => l.phase, show: (l) => ({ p1: '1', p2: '2', p3: '3+' })[l.phase] ?? l.phase },
    {
      key: 'rating',
      label: 'Rating',
      title: 'your rating of the climb: its slow rooms minus its fast ones, lower is better; ties: fewest enemy spawn points first',
      get: (l) => scores[l.i].score,
      show: (l) => {
        const { score, rated } = scores[l.i]
        return score === null || (score === 0 && !rated) ? '–' : signed(score)
      },
    },
    numbers('enemies', 'Enemy spawns', "enemy spawn points in the climb's rooms: the places enemies can appear, not how many do (waves are rolled in play)", count('enemies_min')),
    numbers('climb', 'Metres up', 'height of the boss room over the start room. It only varies in phase 1, where the rooms chain door to door; in phases 2 and 3 every room hangs off the hub', (l) => l.k[list.keyAt.climb]),
    ...Object.entries(COUNTED).map(([key, label]) => ({ ...numbers(key, label, `${COUNT_LABEL[key] ?? label} on the climb`, count(key)), pic: key })),
  ]
}

// ---- filters
export type MarksShown = '' | 'norejects' | 'picks'
export type Filters = {
  phases: ReadonlySet<string>
  orb: Orb
  marks: MarksShown
  q: string
  numbers: NumberFilter[]
  steps: Steps
  sort: Sort
}
const USUAL: Sort = { key: 'rating', dir: 1 }

export function filtersToText(f: Filters) {
  const p = new URLSearchParams()
  if (f.phases.size) p.set('ph', [...f.phases].join(','))
  if (f.orb) p.set('orb', f.orb)
  if (f.marks) p.set('mk', f.marks)
  if (f.q) p.set('q', f.q)
  if (f.steps.size) p.set('steps', stepsText(f.steps))
  if (f.numbers.length) p.set('f', filtersText(f.numbers))
  const sort = sortText(f.sort, USUAL)
  if (sort) p.set('sort', sort)
  return p.toString()
}
export function filtersFromText(list: TowerList, text: string): Filters {
  const p = new URLSearchParams(text)
  const known = new Set(list.phases.map((x) => x.key))
  const keys = new Set(towerColumns(list, [], {}).map((c) => c.key))
  const phases = new Set((p.get('ph') || '').split(',').filter((x) => known.has(x)))
  const marks = p.get('mk')
  return {
    phases,
    orb: p.get('orb') === 'no' ? 'no' : '',
    marks: marks === 'picks' || marks === 'norejects' ? marks : '',
    q: p.get('q') || '',
    numbers: parseFilters(p.get('f'), keys),
    // slots belong to one phase, and only to rooms this data knows (or the fork's gap): a typo, or a room a newer build
    // dropped, is ignored
    steps: phases.size === 1 ? parseSteps(p.get('steps'), (name) => name === GAP || list.rooms.has(name)) : new Map(),
    sort: parseSort(p.get('sort'), keys, USUAL),
  }
}

export type Lenient = { anyPhase?: boolean; anyOrb?: boolean; anyStep?: boolean; excluded?: boolean }
/** Whether a layout passes the filters, less those left out. */
export function matcher(f: Filters, column: Map<string, Column<TowerRow>>, scores: Scores, marks: Ratings['marks']) {
  const tokens = words(f.q)
  const folder = folderOf(f.orb)
  const steps = [...f.steps]
  return (l: TowerRow, { anyPhase, anyOrb, anyStep, excluded }: Lenient = {}) => {
    if (!excluded && scores[l.i].score === null) return false
    if (!anyPhase && f.phases.size && !f.phases.has(l.phase)) return false
    if (!anyOrb && l.folder !== folder) return false
    if (f.marks === 'picks' && marks[l.key] !== 'pick') return false
    if (f.marks === 'norejects' && marks[l.key] === 'reject') return false
    if (!anyStep && steps.some(([i, name]) => l.slots[i] !== name)) return false
    if (!passes(l, f.numbers, column)) return false
    return tokens.every((t) => l.text.includes(t))
  }
}

export function sortRows(list: TowerList, rows: TowerRow[], sort: Sort, column: Map<string, Column<TowerRow>>) {
  const col = column.get(sort.key) ?? column.get(USUAL.key)!
  const enemies = list.countAt.enemies_min
  return rows.sort((a, b) => compare(col, sort.dir, a, b) || a.cr[enemies] - b.cr[enemies] || a.seed - b.seed)
}

// ---- the climb steps
export type SlotRoom = { name: string; left: number; hidden: number }
export type Slot = { i: number; picked?: string; rooms: SlotRoom[] }
/** For each slot of one phase's climbs, the rooms it can hold, with how many layouts take each. They come from every
 * layout the filters keep, excluded ones too, so an excluded room can be let back in. */
export function slotsOf(pool: TowerRow[], steps: Steps, scores: Scores): Slot[] {
  const picks = [...steps]
  // a slot's rooms are the layouts' that miss no pick but, at most, that slot's own
  const counted: Map<string, SlotRoom>[] = []
  for (const l of pool) {
    const missed = picks.filter(([i, name]) => l.slots[i] !== name)
    if (missed.length > 1) continue
    const only = missed[0]?.[0]
    l.slots.forEach((name, i) => {
      if (only !== undefined && only !== i) return
      const at = (counted[i] ??= new Map())
      let room = at.get(name)
      if (!room) at.set(name, (room = { name, left: 0, hidden: 0 }))
      if (scores[l.i].score === null) room.hidden++
      else room.left++
    })
  }
  const length = pool.reduce((most, l) => Math.max(most, l.slots.length), 0)
  return Array.from({ length }, (_, i): Slot => {
    const at = counted[i] ?? new Map<string, SlotRoom>()
    const picked = steps.get(i)
    if (picked !== undefined && !at.has(picked)) at.set(picked, { name: picked, left: 0, hidden: 0 })
    return { i, picked, rooms: [...at.values()].sort((a, b) => b.left + b.hidden - a.left - a.hidden || a.name.localeCompare(b.name)) }
  }).filter((s) => s.rooms.length)
}
