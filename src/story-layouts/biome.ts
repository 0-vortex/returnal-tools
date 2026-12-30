import { loadOnce } from '~/layout-viewer/browser'
import { type Point, type RoomContent, type Shape, nick } from '~/layout-viewer/rooms'
import { loadStoryList } from './list'
import { type RouteOf, SPOTS, type Sunface, roomsOn } from './sunface'

// One biome's layouts, for the map page.

export type Placed = [room: number, group: number, cls: number, x: number, y: number, z: number, grapple: 0 | 1]
export type Layout = {
  s: number // seed
  st: string // story state
  x: 0 | 1
  c: 'tutorial' | 'true1' | 'first' | 'ngplus' | 'other'
  sf: string // story flags set
  v: string
  t: string // templates
  f: string // the game's file
  i: number // index in it
  n: number[] // each room's id
  g: [number, number, number, number, number][] // each room's place: x, y, z, cos, sin
  l: [number, number, number, number, number][] // doors: room, room, x, y, z
  r: number[] // the route, room by room
  via: string
  a: number // start room
  b: number // boss room, or -1
  mp: number[] // main-path rooms
  ex: [number, number, number][] // exits: room, rooms and metres to it
  loc: Placed[]
  sun?: Sunface // New Game+ layouts
  tw?: { k: string; f: string[]; z: [number, number] | null }
  k: Record<'rooms' | 'mainpath' | 'bossHops' | 'bossMetres' | 'routeHops' | 'routeMetres' | 'teleports' | 'lockdownsExpected' | 'score', number> & {
    route: Record<string, number>
    layout: Record<string, number>
    routeOther?: string
  }
}
export type Biome = {
  name: string
  names: string[]
  types: string[]
  walk: (0 | 1)[]
  shapes: (Shape | null)[]
  classes: string[]
  content: Record<string, RoomContent>
  layouts: Layout[]
}
/** route: what the layout's r holds, when it isn't the route to the boss. */
export type Opened = { biome: Biome; layout: Layout; route?: RouteOf }

const files = import.meta.glob<string>('./data/biomes/*.json', { query: '?url', import: 'default', eager: true })
const fileOf = (slug: string) => files[`./data/biomes/${slug}.json`]

/** The layout an address names (b=biome&s=seed; the seed alone is looked up in the list). */
export async function openLayout(address: string): Promise<Opened> {
  const p = new URLSearchParams(address)
  const seed = Number(p.get('s'))
  if (!Number.isFinite(seed) || seed <= 0) throw new Error('No seed in this address.')
  let url = fileOf(p.get('b') ?? '')
  if (!url) {
    const hit = (await loadStoryList()).rows.find((l) => l.s === seed)
    if (!hit) throw new Error(`Seed ${seed} isn't in the story list of any biome.`)
    url = fileOf(hit.slug)
  }
  const biome = await loadOnce<Biome>(url)
  const layout = biome.layouts.find((l) => l.s === seed)
  if (!layout) throw new Error(`Seed ${seed} isn't in the story list of ${biome.name}.`)
  return { biome, layout }
}

/** The layout with another route for the map to draw. */
export function along(open: Opened, route: RouteOf): Opened {
  const rooms = route === 'boss' ? null : roomsOn(open.layout.sun, route)
  return rooms ? { ...open, route, layout: { ...open.layout, r: rooms } } : open
}

export const roomName = ({ biome, layout }: Opened, i: number) => biome.names[layout.n[i]]
export const roomType = ({ biome, layout }: Opened, i: number) => biome.types[layout.n[i]]
export const roomShape = ({ biome, layout }: Opened, i: number) => biome.shapes[layout.n[i]]
export const roomContent = ({ biome, layout }: Opened, i: number): RoomContent | undefined => biome.content[`${layout.n[i]}|${layout.st}`]
export const short = (name: string) => nick(name) || name.replace(/^(AF|SW|CD|CI|IC|UR)_/, '')

/** The room with the biome's sunface fragment, in the layouts of the sunface run, or -1. */
export const fragmentRoom = ({ biome, layout }: Opened) => (layout.sun ? layout.n.findIndex((id) => biome.names[id] in SPOTS) : -1)

/** The route's rooms in the order a run first enters them. */
export const routeOrder = (l: Layout) => [...new Set(l.r)]

/** Where the door between two rooms is, or null when none joins them. */
export function doorBetween(l: Layout, a: number, b: number): Point | null {
  const d = l.l.find(([x, y]) => (x === a && y === b) || (x === b && y === a))
  return d ? [d[2], d[3]] : null
}

// lockdowns, from our table and the runners' play
export const LOCK_SAYS: Record<string, string> = {
  every: 'locks down on every first visit',
  arena: 'locks down when its arena starts',
  seen: 'locks down (seen in play; the code reading has it draw)',
  drawn: 'may lock down: the encounter drawn decides',
}
export const LOCK_SHORT: Record<string, string> = { every: 'locks down', arena: 'arena lockdown', seen: 'locks down', drawn: 'may lock down' }
