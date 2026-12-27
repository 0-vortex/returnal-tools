import { loadJson } from '~/layout-viewer/browser'
import type { RoomContent, Shape } from '~/layout-viewer/rooms'

// One Tower layout, for the map page.

export type Layout = {
  s: number // seed
  st: string // folder
  v: string
  t: string // templates
  f: string // the game's file
  i: number // index in it
  n: number[] // each room's id
  g: [number, number, number, number, number][] // each room's place: x, y, z, cos, sin
  l: [number, number, number, number, number][] // doors: room, room, x, y, z
  r: number[] // the climb, room by room
  via?: string
  a: number // start room
  b: number // boss room
  climb: number // metres up
  loc: [room: number, group: number, cls: number, x: number, y: number, z: number, grapple: 0 | 1][]
  k: { rooms: number; route: Record<string, number>; layout: Record<string, number> }
}
type Tables = { names: string[]; types: string[]; walk: (0 | 1)[]; shapes: (Shape | null)[]; content: Record<string, RoomContent> }
export type Opened = Tables & { file: string; phase: string; layout: Layout }

const files = import.meta.glob<string>('./data/files/*.json', { query: '?url', import: 'default', eager: true })

/** The layout an address names (c=file&i=index). A file holds up to 3,000 layouts: only its tables and this one stay. */
export async function openLayout(address: string): Promise<Opened> {
  const p = new URLSearchParams(address)
  const file = p.get('c') ?? '', index = Number(p.get('i') ?? NaN)
  const url = files[`./data/files/${file}.json`]
  if (!url || !Number.isInteger(index)) throw new Error('No Tower layout in this address.')
  const { layouts, names, types, walk, shapes, content } = await loadJson<Tables & { layouts: Layout[] }>(url)
  const layout = layouts.find((l) => l.i === index)
  if (!layout) throw new Error(`Layout #${index} isn't in file ${file}.`)
  return { names, types, walk, shapes, content, file, phase: file.split('-')[0], layout }
}

export const roomName = (o: Opened, i: number) => o.names[o.layout.n[i]]
export const roomType = (o: Opened, i: number) => o.types[o.layout.n[i]]
export const roomContent = (o: Opened, i: number): RoomContent | undefined => o.content[`${o.layout.n[i]}|${o.layout.st}`]
export const metresUp = ({ layout: l }: Opened, i: number) => Math.round((l.g[i][2] - l.g[l.a][2]) / 100)
export const climbOf = (l: Layout) => [...new Set(l.r)]
export const sideOf = (o: Opened) => {
  const climb = new Set(o.layout.r)
  return [...o.layout.n.keys()].filter((i) => o.walk[o.layout.n[i]] === 1 && !climb.has(i))
}

// ---- where each room's card goes
export const CARD = { w: 200, h: 128 }
const GAP = 26, LANE = 240, PAD = 18
export type Spot = { x: number; y: number }

/** The climb from the start (bottom) to the boss (top), side rooms in lanes beside the climb room they belong to. */
export function arrange(o: Opened) {
  const l = o.layout
  const climb = climbOf(l)
  const at = new Map(climb.map((i, k): [number, Spot] => [i, { x: PAD + 44, y: PAD + (climb.length - 1 - k) * (CARD.h + GAP) }]))
  const partner = new Map<number, number>()
  // a side room goes beside the room it links to (a climb room, or a side room already placed), else beside the climb
  // room nearest in height: in the first lane right of its partner that is free there, so no two cards share a spot
  const taken = new Set([...at.values()].map((p) => `${p.x},${p.y}`))
  const height = (i: number) => l.g[i][2]
  for (const i of sideOf(o).sort((a, b) => height(a) - height(b))) {
    const link = l.l.find(([a, b]) => (a === i && at.has(b) && b !== l.a) || (b === i && at.has(a) && a !== l.a))
    const beside = link
      ? link[0] === i
        ? link[1]
        : link[0]
      : climb.reduce((best, k) => (Math.abs(height(k) - height(i)) < Math.abs(height(best) - height(i)) ? k : best), climb[0])
    const { x: from, y } = at.get(beside)!
    let x = from + LANE
    while (taken.has(`${x},${y}`)) x += LANE
    taken.add(`${x},${y}`)
    at.set(i, { x, y })
    partner.set(i, beside)
  }
  return {
    climb,
    at,
    partner,
    stepX: PAD + 18,
    width: Math.max(...[...at.values()].map((p) => p.x)) + CARD.w + PAD,
    height: climb.length * (CARD.h + GAP) + PAD * 2,
  }
}
