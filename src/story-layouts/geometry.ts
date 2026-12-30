import { type Kind, type Point, bandsOf, kindOf } from '~/layout-viewer/rooms'
import { type Layout, type Opened, fragmentRoom, roomContent, roomName, roomShape, roomType, routeOrder } from './biome'
import { SPOTS } from './sunface'

// A layout as a map: world centimetres seen from above, turned as the visitor chose.

type Box = [x0: number, y0: number, x1: number, y1: number]
type Loop = Point[]
export type MapRoom = {
  i: number
  at: Point // where its label, marks and route line go
  floors: { share: number | null; d: string }[]
  rim: string
  box: Box
  area: number
  /** Drawn from its map mesh; else around its doors and pickups. */
  real: boolean
  walkable: boolean
  z: number
  kind: Kind
}
export type MapGeometry = {
  rooms: MapRoom[]
  placed: Point[] // where each of the layout's placed things is
  fragment: { room: number; at: Point } | null // the sunface fragment's spot
  bounds: Box
  routeBounds: Box | null
  /** The route door to door, and the jumps where no door joins two rooms. */
  walked: Point[][]
  jumps: Point[][]
}

const turner = (turns: number) => (x: number, y: number): Point => {
  let p: Point = [y, -x] // top-down, X up and Y right (UE is left-handed, Z up)
  for (let r = 0; r < turns; r++) p = [-p[1], p[0]]
  return p
}

function hull(points: Point[]): Loop {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  if (p.length < 3) return p
  const cross = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const side = (from: Point[]) => {
    const out: Point[] = []
    for (const q of from) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop()
      out.push(q)
    }
    return out.slice(0, -1)
  }
  return [...side(p), ...side(p.reverse())]
}
/** A rounded outline around a room's points: the hull of small circles around each point (rooms with no shape). */
const rounded = (points: Point[], r: number) =>
  hull(points.flatMap(([x, y]) => Array.from({ length: 14 }, (_, k): Point => [x + r * Math.cos((k / 14) * Math.PI * 2), y + r * Math.sin((k / 14) * Math.PI * 2)])))

const signedArea = (loop: Loop) =>
  loop.reduce((sum, [x1, y1], k) => {
    const [x2, y2] = loop[(k + 1) % loop.length]
    return sum + (x1 * y2 - x2 * y1)
  }, 0) / 2
const path = (loops: Loop[]) => loops.map((loop) => `M${loop.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join('L')}Z`).join('')

function boxOf(loops: Loop[]): Box {
  const box: Box = [Infinity, Infinity, -Infinity, -Infinity]
  for (const loop of loops) for (const [x, y] of loop) grow(box, [x, y, x, y])
  return box
}
function grow(box: Box, by: Box) {
  box[0] = Math.min(box[0], by[0])
  box[1] = Math.min(box[1], by[1])
  box[2] = Math.max(box[2], by[2])
  box[3] = Math.max(box[3], by[3])
}
function around(boxes: Box[], pad: number): Box | null {
  if (!boxes.length) return null
  const box: Box = [Infinity, Infinity, -Infinity, -Infinity]
  for (const b of boxes) grow(box, b)
  return [box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad]
}

/** The room's part in the layout, for its kind. */
function roleOf(open: Opened, i: number) {
  const { layout: l } = open
  if (i === l.a) return 'start'
  if (i === l.b || roomType(open, i) === 'JudgeBoss') return 'boss'
  return l.ex.some(([room]) => room === i) ? 'exit' : ''
}

/** Which piece of the layout each room is in: rooms joined by doors are one piece. Pieces are numbered in route order. */
function piecesOf(l: Layout) {
  const piece = l.n.map(() => -1)
  const next: number[][] = l.n.map(() => [])
  for (const [a, b] of l.l) {
    next[a].push(b)
    next[b].push(a)
  }
  let count = 0
  for (const from of [l.a, ...routeOrder(l), ...l.n.keys()]) {
    if (from < 0 || piece[from] !== -1) continue
    const queue = [from]
    piece[from] = count
    for (let k = 0; k < queue.length; k++) {
      for (const b of next[queue[k]]) {
        if (piece[b] !== -1) continue
        piece[b] = count
        queue.push(b)
      }
    }
    count++
  }
  return { piece, count }
}

export function buildMap(open: Opened, turns: number): MapGeometry {
  const { biome, layout: l } = open
  const project = turner(turns)

  // each room's own points: its doors, then what the layout places in it
  const own: Point[][] = l.n.map(() => [])
  for (const [a, b, x, y] of l.l) for (const room of [a, b]) own[room].push(project(x, y))
  for (const [room, , , x, y] of l.loc) own[room].push(project(x, y))

  const flat = l.n.map((id, i) => {
    const [x, y, , c, s] = l.g[i]
    const shape = roomShape(open, i)
    if (shape) {
      // room space to world: a turn about Z, then the room's place; shapes are in decimetres
      const toMap = (lx: number, ly: number) => project(lx * 10 * c - ly * 10 * s + x, lx * 10 * s + ly * 10 * c + y)
      const [px, py] = shape[1] as Point
      const bands = bandsOf(shape).map((b) => ({
        share: b.share,
        loops: b.loops.map((loop): Loop => Array.from({ length: loop.length / 2 }, (_, k) => toMap(loop[k * 2], loop[k * 2 + 1]))),
      }))
      return { real: true, walkable: biome.walk[id] === 1, at: toMap(px, py), bands }
    }
    const p = own[i].length ? own[i] : [project(x, y)]
    let span = 0
    for (const a of p) for (const b of p) span = Math.max(span, Math.hypot(a[0] - b[0], a[1] - b[1]))
    const loop = rounded(p, Math.min(2200, Math.max(700, (p.length <= 2 ? 0.32 : 0.12) * span)))
    const mean = (k: 0 | 1) => p.reduce((sum, q) => sum + q[k], 0) / p.length
    return { real: false, walkable: biome.walk[id] === 1, at: [mean(0), mean(1)] as Point, bands: [{ share: null, loops: [loop] }] }
  })

  // Pieces that no door connects (teleporters, eagle nests, the judge room) sit far apart in the world; a run jumps
  // between them. Draw each next to the one before, in route order, so the map stays readable.
  const { piece, count } = piecesOf(l)
  const boxes = Array.from({ length: count }, (): Box => [Infinity, Infinity, -Infinity, -Infinity])
  flat.forEach((r, i) => r.walkable && grow(boxes[piece[i]], boxOf(r.bands.flatMap((b) => b.loops))))
  const shift: Point[] = boxes.map(() => [0, 0])
  let right = boxes[0][2]
  const middle = (boxes[0][1] + boxes[0][3]) / 2
  boxes.forEach((b, k) => {
    if (k === 0 || !Number.isFinite(b[0])) return
    shift[k] = [right + 6000 - b[0], middle - (b[1] + b[3]) / 2]
    right += 6000 + (b[2] - b[0])
  })
  const move = ([x, y]: Point, room: number): Point => [x + shift[piece[room]][0], y + shift[piece[room]][1]]

  const rooms = flat.map((r, i): MapRoom => {
    const bands = r.bands.map((b) => ({ share: b.share, loops: b.loops.map((loop) => loop.map((p) => move(p, i))) }))
    const loops = bands.flatMap((b) => b.loops)
    return {
      i,
      at: move(r.at, i),
      floors: bands.map((b) => ({ share: b.share, d: path(b.loops) })),
      rim: path(loops),
      box: boxOf(loops),
      area: Math.abs(loops.reduce((sum, loop) => sum + signedArea(loop), 0)),
      real: r.real,
      walkable: r.walkable,
      z: l.g[i][2],
      kind: kindOf(roomType(open, i), roomName(open, i), roomContent(open, i)?.lk, roleOf(open, i)),
    }
  })

  const sunRoom = fragmentRoom(open)
  let fragment: MapGeometry['fragment'] = null
  if (sunRoom >= 0) {
    const [x, y, , c, s] = l.g[sunRoom]
    const [sx, sy] = SPOTS[roomName(open, sunRoom)]
    fragment = { room: sunRoom, at: move(project(sx * c - sy * s + x, sx * s + sy * c + y), sunRoom) }
  }

  // the route, door to door from the start room; a step with no door is a jump. A trip for the fragment goes to its spot
  let toSpot = open.route === 'fragment' || open.route === 'house-fragment' ? fragment : null
  const walked: Point[][] = []
  const jumps: Point[][] = []
  if (l.r.length) {
    let at = rooms[l.r[0]].at
    let run = [at]
    for (let k = 1; k < l.r.length; k++) {
      const [a, b] = [l.r[k - 1], l.r[k]]
      if (a === b) continue
      const door = l.l.find(([x, y]) => (x === a && y === b) || (x === b && y === a))
      if (door) {
        at = move(project(door[2], door[3]), door[0])
        run.push(at)
      } else {
        if (run.length > 1) walked.push(run)
        jumps.push([at, rooms[b].at])
        at = rooms[b].at
        run = [at]
      }
      if (toSpot?.room === b) {
        at = toSpot.at
        run.push(at)
        toSpot = null
      }
    }
    const last = l.r[l.r.length - 1]
    if (!(open.route && fragment?.room === last)) run.push(rooms[last].at)
    walked.push(run)
  }

  return {
    rooms,
    fragment,
    placed: l.loc.map(([room, , , x, y]) => move(project(x, y), room)),
    bounds: around(rooms.filter((r) => r.walkable).map((r) => r.box), 1500) ?? [0, 0, 1, 1],
    routeBounds: around(routeOrder(l).map((i) => rooms[i].box), 2500),
    walked,
    jumps,
  }
}
