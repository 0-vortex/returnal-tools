import catalog from './catalog.json'
import { NICKNAMES } from './nicknames'

// What the story and the Tower visualisers share about rooms: names, kinds, colours and floor shapes.

export const { groups: GROUPS, counts: COUNTS, built: BUILT } = catalog
export const COUNT_LABEL: Record<string, string> = Object.fromEntries(COUNTS.map((c) => [c.key, c.label]))
export const isDoor = (key: string) => key.startsWith('door_')

export const nick = (name: string) => NICKNAMES[name] || ''
export const named = (name: string) => (nick(name) ? `${nick(name)} · ${name}` : name)

export const fmt = (n: number | null | undefined) => (n === null || n === undefined ? '–' : Number(n).toLocaleString('en-GB'))
export const range = (a: number, b: number) => (a === b ? fmt(a) : `${fmt(a)}–${fmt(b)}`)

// ---- a colour per room kind, lighter where the floor is higher
export const KINDS = [
  ['start', 'start', '#e8c547'],
  ['story', 'story and tutorial', '#7f9a5a'],
  ['corridor', 'corridor', '#3f6f86'],
  ['room', 'main room', '#2f8478'],
  ['lockdown', 'locks down', '#b4583c'],
  ['reward', 'reward', '#8a63c9'],
  ['shop', 'shop', '#c9952f'],
  ['preboss', 'pre-boss', '#d0762e'],
  ['boss', 'boss', '#d8424f'],
  ['exit', 'biome exit', '#4a86d4'],
] as const
export type Kind = (typeof KINDS)[number][0]
export const KIND_COLOUR = Object.fromEntries(KINDS.map(([k, , c]) => [k, c])) as Record<Kind, string>

const STORY_TYPES = new Set(['Introduction', 'Prologue', 'PrologueTest', 'Story', 'StoryChurch', 'Tutorial', 'MoodInteract'])
const CORRIDOR_TYPES = new Set(['Tiny', 'Corridor', 'ForestConnector', 'StoryCorridor'])

/** A room's kind from its type, name, lockdown and role in the layout (start, boss, exit), for its colour. */
export function kindOf(type: string, name: string, lockdown?: string, role = ''): Kind {
  if (role === 'start' || type === 'Start') return 'start'
  if (role === 'boss' || type === 'Boss' || type === 'JudgeBoss') return 'boss'
  if (role === 'exit' || type === 'BiomeExit' || /_Exit/.test(name)) return 'exit'
  if (type === 'PreBoss') return 'preboss'
  if (type === 'Shop' || /Shop/i.test(name)) return 'shop'
  if (/reward|resurrect|altar/i.test(type || '') || /_Reward|_Altar/i.test(name)) return 'reward'
  if (lockdown === 'every' || lockdown === 'arena' || lockdown === 'seen') return 'lockdown'
  if (CORRIDOR_TYPES.has(type) || /Connector|Corridor/i.test(name)) return 'corridor'
  if (STORY_TYPES.has(type)) return 'story'
  return 'room'
}

/** A colour mixed with white by t (0 to 1). */
export function mix(hex: string, t: number) {
  const v = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16))
  return `#${v.map((x) => Math.round(x + (255 - x) * t).toString(16).padStart(2, '0')).join('')}`
}

/** A floor's fill: its kind's colour, lighter where higher (share 0 to 1), or a middle tone for a floor at one height. */
export const shade = (kind: Kind, share: number | null) => mix(KIND_COLOUR[kind], share === null ? 0.12 : 0.05 + 0.5 * share)

// ---- floor shapes
export type Point = [number, number]
/** A room's floor in the data: [1, label point, loop...] or [3, label point, [height share in %, loop...]...]. Room
 * space, decimetres, each loop flat (x, y, x, y...). The lists' shapes come without the label point. */
export type Shape = [1 | 3, ...unknown[]]
export type Band = { share: number | null; loops: number[][] }

export function bandsOf(shape: Shape, label = true): Band[] {
  const rest = shape.slice(label ? 2 : 1)
  if (shape[0] !== 3) return [{ share: null, loops: rest as number[][] }]
  return (rest as [number, ...number[][]][]).map(([share, ...loops]) => ({ share: share / 100, loops }))
}

// a floor is drawn the same way up in every layout: up is the room's +X, as on the map
const turn = (x: number, y: number): Point => [y, -x]

/** Fits a floor into a box: the function from room space (centimetres) to the box, or null with nothing to fit. */
export function fitFloor(bands: Band[], others: Point[], box: { x: number; y: number; w: number; h: number }, padding: number) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  const grow = (x: number, y: number) => {
    const [a, b] = turn(x, y)
    x0 = Math.min(x0, a)
    y0 = Math.min(y0, b)
    x1 = Math.max(x1, a)
    y1 = Math.max(y1, b)
  }
  for (const b of bands) for (const loop of b.loops) for (let k = 0; k < loop.length; k += 2) grow(loop[k] * 10, loop[k + 1] * 10)
  for (const [x, y] of others) grow(x, y)
  if (x0 === Infinity) return null
  const pad = padding * Math.max(x1 - x0, y1 - y0, 1)
  x0 -= pad
  y0 -= pad
  x1 += pad
  y1 += pad
  const scale = Math.min(box.w / (x1 - x0), box.h / (y1 - y0))
  const ox = box.x + (box.w - (x1 - x0) * scale) / 2
  const oy = box.y + (box.h - (y1 - y0) * scale) / 2
  return (x: number, y: number): Point => {
    const [a, b] = turn(x, y)
    return [ox + (a - x0) * scale, oy + (b - y0) * scale]
  }
}

/** A band's loops as an svg path, through the function fitFloor gave. */
export const floorPath = (loops: number[][], place: (x: number, y: number) => Point) =>
  loops
    .map((loop) => {
      const at: string[] = []
      for (let k = 0; k < loop.length; k += 2) {
        const [x, y] = place(loop[k] * 10, loop[k + 1] * 10)
        at.push(`${x.toFixed(1)},${y.toFixed(1)}`)
      }
      return `M${at.join('L')}Z`
    })
    .join('')

/** What the room maps hold for a room in one story state. */
export type RoomContent = {
  lk: string // lockdown: every, arena, seen, drawn or none
  lt: string
  e: [number, number] // enemy spawn points, min and max over the room's variants
  h: [number, number] // hazards, the same way
  p: Record<string, number>
  o: string
}
export const groupLabel = (key: string) => GROUPS.find((g) => g.key === key)?.label ?? key

/** World centimetres to a room's own space (rooms turn about Z only: [x, y, z, cos, sin]). */
export function toRoom([x, y, , c, s]: number[], [wx, wy]: Point): Point {
  const dx = wx - x
  const dy = wy - y
  return [dx * c + dy * s, -dx * s + dy * c]
}

/** Every count of a layout, on its route and in the whole of it, as label and "route / layout" text. */
export const countRows = (route: Record<string, number>, layout: Record<string, number>): [string, string][] =>
  COUNTS.filter((c) => !c.key.endsWith('_max')).map((c) => {
    const max = c.key.endsWith('_min') ? c.key.replace('_min', '_max') : null
    const text = (of: Record<string, number>) => (max ? range(of[c.key], of[max]) : fmt(of[c.key]))
    return [c.label.replace(', min', ''), `${text(route)} / ${text(layout)}`]
  })
