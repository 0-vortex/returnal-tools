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
import { COUNT_LABEL, type Shape, fmt, nick, range } from '~/layout-viewer/rooms'
import listUrl from './data/list.json?url'
import { mapUrl } from './links'
import { type Sunface, TRIPS, type Trip, isTrip, metresOn, rankOn } from './sunface'

// The story list: every layout's numbers, its filters and their text in the address.

type RawLayout = {
  b: number // biome
  c: number // category
  s: number // seed
  st: string // story state
  x: 0 | 1 // SpeedrunKit's default for another story state
  sf: string // story flags set
  t: string // room templates
  v: string
  rt: number[] // the route's rooms
  k: number[] // key numbers, named by the list's k
  cr: number[] // counts on the route, named by the list's counts
  cl: number[] // counts in the whole layout
  tw?: 'fast' | 'slow' // Derelict Citadel's central tower
  sun?: Sunface // New Game+ layouts
}
type Biome = { slug: string; name: string; names: string[]; types: string[]; thumbs: (Shape | null)[]; lk: string[] }
type Category = { key: string; label: string; b: number; c: string; title: string }
type RawList = { biomes: Biome[]; sets: Category[]; layouts: RawLayout[]; k: string[]; counts: string[] }

export type StoryRow = RawLayout & { i: number; slug: string; set: string; names: string[]; state: string; text: string }
export type StoryList = { biomes: Biome[]; sets: Category[]; rows: StoryRow[]; keyAt: Record<string, number>; countAt: Record<string, number> }

const places = (names: string[]) => Object.fromEntries(names.map((n, i) => [n, i]))
let ready: Promise<StoryList> | undefined
export function loadStoryList(): Promise<StoryList> {
  ready ??= loadOnce<RawList>(listUrl).then((raw) => {
    // every story flag of a biome: New Game+ has all of them set, or all but a few
    const flags = raw.biomes.map((_, b) => [...new Set(raw.layouts.flatMap((l) => (l.b === b && l.sf ? l.sf.split(', ') : [])))])
    const stateOf = (l: RawLayout) => {
      if (!l.sun) return l.sf || (l.x ? '(none)' : 'first visit')
      const set = new Set(l.sf.split(', '))
      const missing = flags[l.b].filter((name) => !set.has(name))
      return missing.length ? `all but ${missing.join(', ')}` : 'all flags'
    }
    return {
      biomes: raw.biomes,
      sets: raw.sets,
      keyAt: places(raw.k),
      countAt: places(raw.counts),
      rows: raw.layouts.map((l, i) => {
        const biome = raw.biomes[l.b]
        const names = l.rt.map((id) => biome.names[id])
        const text = [String(l.s), biome.name, l.t, l.sf, l.st, l.v, l.tw ? `${l.tw} tower` : '', ...names, ...names.map(nick)].join(' ').toLowerCase()
        return { ...l, i, slug: biome.slug, set: raw.sets[l.c].key, names, state: stateOf(l), text }
      }),
    }
  })
  ready.catch(() => (ready = undefined))
  return ready
}

// categories in run order: Overgrown Ruins' tutorial and true biome 1, each other biome's first visit, New Game+, other
// story states. The last two hold every biome.
export const isMixed = (c: Category) => c.b < 0
export const isNewGamePlus = (c: Category) => c.c === 'ngplus'
export const groupOf = (list: StoryList, l: StoryRow) => (isMixed(list.sets[l.c]) ? 1000 * (l.c + 1) + l.b : l.c)
export const groupName = (list: StoryList, l: StoryRow) =>
  isMixed(list.sets[l.c]) ? `${list.sets[l.c].label}: ${list.biomes[l.b].name}` : list.sets[l.c].label

// ---- columns
export type Where = 'route' | 'layout'
type Spec = { label: string; title?: string; pic?: string }
const COUNTED: Record<string, Spec> = {
  elites: { label: 'Elites', pic: 'elites' },
  malignant: { label: 'Malignant', pic: 'malignant' },
  healing: { label: 'Silphium', pic: 'healing' },
  maxhealth: { label: 'Resin', pic: 'maxhealth' },
  obolites: { label: 'Obolites', pic: 'obolites' },
  clarity: { label: 'Clarity', pic: 'clarity' },
  calibrators: { label: 'Calibr.', pic: 'calibrators' },
  parasites: { label: 'Parasites', pic: 'parasites' },
  artifacts: { label: 'Artifacts', pic: 'artifacts' },
  consumables: { label: 'Consum.', pic: 'consumables' },
  weapons: { label: 'Weapons', pic: 'weapons' },
  keys: { label: 'Keys', pic: 'keys' },
  chests: { label: 'Chests', pic: 'chests' },
  grapple: { label: 'Grapple', title: 'pickups on HookShotBonus spots (likely need the grapple)' },
  reward_rooms: { label: 'Rewards' },
  shops: { label: 'Shops' },
}

/** The table's columns; the counts are the route's or the whole layout's, and the sunface run's metres are the trip's. */
export function storyColumns(list: StoryList, where: Where, trip: Trip = 'fragment'): Column<StoryRow>[] {
  const key = (name: string) => (l: StoryRow) => l.k[list.keyAt[name]]
  const count = (name: string) => (l: StoryRow) => (where === 'route' ? l.cr : l.cl)[list.countAt[name]]
  const numbers = (k: string, label: string, title: string, get: (l: StoryRow) => number | null): Column<StoryRow> => ({ key: k, label, title, get, show: (l) => fmt(get(l)) })
  const texts = (k: string, label: string, title: string, get: (l: StoryRow) => string): Column<StoryRow> => ({ key: k, label, title, text: true, get, show: get })
  return [
    { key: 's', label: 'Seed', title: 'Seed', cls: 'seed', noFilter: true, get: (l) => l.s, show: (l) => String(l.s) },
    { ...texts('state', 'Story state', "the story flags set in the layout's story state; first visit when none is", (l) => l.state), widest: 20 },
    { ...texts('t', 'Templates', "the room templates of the layout's variant", (l) => l.t), widest: 17 },
    texts('tw', 'Tower', "Derelict Citadel's central tower, a reading not checked in game: fast with the lower floor CI_CentralTower_Floor_05 (6 grapple hooks and a floater), slow with Floor_06 (1 and 1). Route metres don't count its climb.", (l) => l.tw || ''),
    numbers('sunTo', 'Fragment', "New Game+: metres from the start to the sunface fragment's spot, door to door", (l) => l.sun?.to ?? null),
    numbers('sunTrip', 'Trip', `New Game+: metres of the sunface run's whole trip, door to door: ${TRIPS.find((t) => t.key === trip)!.title}`, (l) => metresOn(l.sun, trip)),
    numbers('routeHops', 'Rooms', 'rooms on the route', key('routeHops')),
    numbers('routeMetres', 'Metres', 'route metres walked: straight lines between room centres', key('routeMetres')),
    numbers('teleports', 'Teleports', 'teleports the route takes', key('teleports')),
    {
      ...numbers('expected', 'Exp. lockdowns', 'expected lockdowns: each room of the route once, at its chance of locking (1, or k/n for a room where k of n templates carry one)', key('lockdownsExpected')),
      show: (l) => (key('lockdownsExpected')(l) ?? 0).toFixed(2),
    },
    numbers('score', 'Score', 'ranks the route: metres walked + 60 m per teleport + 250 m per expected lockdown (assumed weights, not timed)', key('score')),
    numbers('fights', 'Lockdowns', "rooms that lock down: on every first visit or when their arena starts (read in the game's code), and Overgrown Ruins' relay rooms (seen in play). A cleared room stays cleared, so each counts once.", count('fights')),
    numbers('fights_maybe', 'Maybe', "rooms that may lock down: the encounter drawn on the visit decides (read in the game's code)", count('fights_maybe')),
    {
      ...numbers('enemies', 'Enemy pts', 'enemy spawn points, min–max over room variants (filters use the min)', count('enemies_min')),
      show: (l) => range(count('enemies_min')(l), count('enemies_max')(l)),
    },
    {
      ...numbers('hazards', 'Hazard rooms', 'rooms with hazards, min–max over room variants (filters use the min)', count('hazard_rooms_min')),
      show: (l) => range(count('hazard_rooms_min')(l), count('hazard_rooms_max')(l)),
    },
    ...Object.entries(COUNTED).map(([k, c]) => ({ ...numbers(k, c.label, c.title ?? COUNT_LABEL[k] ?? c.label, count(k)), pic: c.pic })),
    numbers('rooms', 'All rooms', 'rooms in the whole layout', key('rooms')),
  ]
}
// a new column sorts the way a runner wants first: fewest rooms, metres and lockdowns; most pickups
export const MOST_FIRST = new Set(Object.keys(COUNTED).filter((k) => k !== 'elites' && k !== 'malignant'))

// ---- filters
export type Filters = {
  sets: ReadonlySet<string>
  where: Where
  q: string
  tower: '' | 'fast' | 'slow'
  /** The sunface run's trip: only SpeedrunKit's shortest layouts for it. */
  trip: '' | Trip
  /** A biome of New Game+, picked for its route steps. */
  biome: string
  numbers: NumberFilter[]
  steps: Steps
  sort: Sort
}
export const USUAL: Sort = { key: 'score', dir: 1 }

export function filtersToText(f: Filters) {
  const p = new URLSearchParams()
  if (f.sets.size) p.set('b', [...f.sets].join(','))
  if (f.where !== 'route') p.set('where', f.where)
  if (f.q) p.set('q', f.q)
  if (f.tower) p.set('tower', f.tower)
  if (f.trip) p.set('sunface', f.trip)
  if (f.biome) p.set('in', f.biome)
  if (f.numbers.length) p.set('f', filtersText(f.numbers))
  if (f.steps.size) p.set('steps', stepsText(f.steps))
  const sort = sortText(f.sort, USUAL)
  if (sort) p.set('sort', sort)
  return p.toString()
}
export function filtersFromText(list: StoryList, text: string): Filters {
  const p = new URLSearchParams(text)
  const sets = new Set(list.sets.map((x) => x.key))
  const keys = new Set(storyColumns(list, 'route').map((c) => c.key))
  const tower = p.get('tower')
  const trip = p.get('sunface')
  const biome = p.get('in')
  return {
    sets: new Set((p.get('b') || '').split(',').filter((x) => sets.has(x))),
    where: p.get('where') === 'layout' ? 'layout' : 'route',
    q: p.get('q') || '',
    tower: tower === 'fast' || tower === 'slow' ? tower : '',
    trip: isTrip(trip) ? trip : '',
    biome: list.biomes.find((b) => b.slug === biome)?.slug ?? '',
    numbers: parseFilters(p.get('f'), keys),
    steps: parseSteps(p.get('steps'), (name) => !!name),
    sort: parseSort(p.get('sort'), keys, USUAL),
  }
}

/** Whether a layout passes the filters. skipStep leaves out that route step's pick ('all': every pick); anySet, the
 * category. */
export function matcher(f: Filters, column: Map<string, Column<StoryRow>>) {
  const tokens = words(f.q)
  return (l: StoryRow, { skipStep, anySet = false }: { skipStep?: number | 'all'; anySet?: boolean } = {}) => {
    if (!anySet && f.sets.size && !f.sets.has(l.set)) return false
    if (!passes(l, f.numbers, column)) return false
    if (!anySet && f.biome && l.slug !== f.biome) return false
    if (f.tower && l.tw !== f.tower) return false
    if (f.trip && !rankOn(l.sun, f.trip)) return false
    if (skipStep !== 'all') for (const [i, name] of f.steps) if (i !== skipStep && l.names[i] !== name) return false
    return tokens.every((t) => l.text.includes(t))
  }
}

export function sortRows(list: StoryList, rows: StoryRow[], sort: Sort, column: Map<string, Column<StoryRow>>) {
  const col = column.get(sort.key) ?? column.get(USUAL.key)!
  const metres = (l: StoryRow) => l.k[list.keyAt.routeMetres] ?? 1e12
  return rows.sort((a, b) => groupOf(list, a) - groupOf(list, b) || compare(col, sort.dir, a, b) || metres(a) - metres(b) || a.s - b.s)
}

export const rowUrl = (l: StoryRow, trip: Filters['trip'] = '') => mapUrl(l.slug, l.s, trip)
