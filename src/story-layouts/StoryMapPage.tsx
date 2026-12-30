import { type KeyboardEvent, type PointerEvent, type ReactNode, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CopyButton, Frame, Row } from '~/layout-viewer/Frame'
import { Toggle } from '~/layout-viewer/ListControls'
import { type CardDoor, RoomCard } from '~/layout-viewer/RoomCard'
import { setHash, useHash, usePrefs } from '~/layout-viewer/browser'
import { GROUPS, KINDS, KIND_COLOUR, type Point, countRows, fmt, groupLabel, isDoor, mix, named, nick, range, shade, toRoom } from '~/layout-viewer/rooms'
import { Mark, Pic, SYMBOLS } from '~/layout-viewer/symbols'
import { useTip } from '~/layout-viewer/useTip'
import { STORY_ABOUT } from './about'
import { LOCK_SAYS, LOCK_SHORT, type Opened, along, doorBetween, openLayout, roomContent, roomName, roomShape, roomType, routeOrder, short } from './biome'
import { type MapGeometry, buildMap } from './geometry'
import { LIST_URL } from './links'
import { type RouteOf, TRIPS, metresOn, rankOn, routesOf } from './sunface'

const ROUTE = '#ffd23f'
const INK = '#071012'
const BADGE = { tutorial: 'tutorial', true1: 'true biome 1', first: 'first visit', ngplus: 'New Game+', other: 'SpeedrunKit default for its story state' }

/** One layout's map; the address names it (#b=biome&s=seed), and for New Game+ the route to draw (&route=fragment). */
export function StoryMapPage() {
  const hash = new URLSearchParams(useHash())
  const asked = hash.get('route')
  hash.delete('route')
  const address = hash.toString()
  const [open, setOpen] = useState<Opened | null>(null)
  const [problem, setProblem] = useState('')
  useEffect(() => {
    let current = true
    setOpen(null)
    setProblem('')
    openLayout(address).then(
      (x) => current && setOpen(x),
      (e: Error) => current && setProblem(e.message),
    )
    return () => {
      current = false
    }
  }, [address])
  const routes = useMemo(() => routesOf(open?.layout.sun), [open])
  const [chosen, setChosen] = useState<RouteOf | null>(null)
  useEffect(() => setChosen(null), [address, asked])
  const route = chosen ?? routes.find((r) => r === asked) ?? routes[0]
  const shown = useMemo(() => open && along(open, route), [open, route])
  const pickRoute = (next: RouteOf) => {
    setChosen(next)
    setHash(`${address}&route=${next}`)
  }
  useEffect(() => {
    document.title = open ? `${open.layout.s} · ${open.biome.name} · Returnal story layouts` : 'Returnal story layouts'
  }, [open])

  return (
    <Frame
      here="story"
      className="mappage"
      about={STORY_ABOUT}
    >
      <div className="title">
        {open ? (
          <Title open={open}>{routes.length > 1 && <RoutePicker routes={routes} value={route} onPick={pickRoute} />}</Title>
        ) : (
          <>
            <span className="meta">{problem || 'Loading…'}</span> {problem && <a href={LIST_URL}>Back to the list</a>}
          </>
        )}
      </div>
      {shown && <StoryMap open={shown} />}
    </Frame>
  )
}

const ROUTE_NAMES: [RouteOf, string, string][] = [...TRIPS.map((t): [RouteOf, string, string] => [t.key, t.label, t.title]), ['boss', 'full route', "The list's route: through every stop the boss door or the exit needs"]]
function RoutePicker({ routes, value, onPick }: { routes: RouteOf[]; value: RouteOf; onPick: (route: RouteOf) => void }) {
  return <Toggle<RouteOf> label="Route" value={value} options={ROUTE_NAMES.filter(([key]) => routes.includes(key))} onPick={onPick} />
}

function Title({ open: { biome, layout: l }, children }: { open: Opened; children?: ReactNode }) {
  const speedrunKit = `["${biome.name}"] = { ${l.s} },`
  return (
    <>
      <h1 className="seed">{l.s}</h1>
      <span className={`badge${l.x ? ' def' : ''}`}>{BADGE[l.c]}</span>
      <span className="meta">{`${biome.name} · ${l.t}${l.v ? ` (${l.v})` : ''} · file ${l.f} #${l.i} · state ${l.st}${l.sf ? ` (${l.sf})` : ''}`}</span>
      <span className="spacer" />
      {children}
      <CopyButton text={() => String(l.s)}>Copy seed</CopyButton>
      <CopyButton text={() => speedrunKit} title={speedrunKit}>
        Copy SpeedrunKit line
      </CopyButton>
      <CopyButton text={() => window.location.href}>Copy link</CopyButton>
    </>
  )
}

type View = { s: number; tx: number; ty: number } // map centimetres to screen pixels
type Hover = { over: (e: PointerEvent, what: ReactNode) => void; move: (e: PointerEvent) => void; out: () => void }

function StoryMap({ open }: { open: Opened }) {
  const [prefs, savePrefs] = usePrefs()
  const turns = prefs.rot ?? 0
  const labels = prefs.labels ?? true
  const cards = prefs.cards ?? true
  const legend = prefs.legend ?? window.innerWidth > 1300
  const details = prefs.side ?? window.innerWidth > 760
  const layers = useMemo(() => new Set(prefs.layers ?? GROUPS.map((g) => g.key).filter((k) => k !== 'other')), [prefs.layers])

  const geo = useMemo(() => buildMap(open, turns), [open, turns])
  const [view, setView] = useState<View>({ s: 0, tx: 0, ty: 0 })
  const [hot, setHot] = useState<number | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const map = useRef<SVGSVGElement>(null)
  /** Whether the visitor has moved the map since it was last fitted. */
  const moved = useRef(false)

  /** The part of the map to draw in: beside the legend where there is room for both, and under the buttons. */
  const free = useCallback(
    (el: SVGSVGElement) => {
      const width = legend ? (wrap.current?.querySelector<HTMLElement>('.legend')?.offsetWidth ?? 0) : 0
      const left = width && el.clientWidth > width * 2.2 ? width + 12 : 0
      const top = 40
      return { left, top, w: el.clientWidth - left, h: el.clientHeight - top }
    },
    [legend],
  )
  const fit = useCallback(
    (what: 'route' | 'all') => {
      const el = map.current
      if (!el?.clientWidth) return
      const [x0, y0, x1, y1] = (what === 'route' && geo.routeBounds) || geo.bounds
      const { left, top, w, h } = free(el)
      const s = Math.min(w / (x1 - x0), h / (y1 - y0))
      setView({ s, tx: left + (w - (x1 - x0) * s) / 2 - x0 * s, ty: top + (h - (y1 - y0) * s) / 2 - y0 * s })
      moved.current = false
    },
    [geo, free],
  )
  // the route fills the map at first, and again when the map changes. When only its box does, a visitor who has moved the
  // map keeps what was in its middle.
  useLayoutEffect(() => {
    const el = map.current
    if (!el) return
    fit('route')
    let w = el.clientWidth, h = el.clientHeight
    const watch = new ResizeObserver(() => {
      const dx = (el.clientWidth - w) / 2, dy = (el.clientHeight - h) / 2
      w = el.clientWidth
      h = el.clientHeight
      if (moved.current) setView((v) => ({ s: v.s, tx: v.tx + dx, ty: v.ty + dy }))
      else fit('route')
    })
    watch.observe(el)
    return () => watch.disconnect()
  }, [fit])

  const focus = useCallback(
    (i: number) => {
      const el = map.current
      if (!el) return
      const [x0, y0, x1, y1] = geo.rooms[i].box
      const { left, top, w, h: all } = free(el)
      // on a phone the room's details lie across the bottom: the room goes above them
      const h = el.clientWidth <= 760 ? all - 130 : all
      // about 180 m across the view, and never so close that the room leaves the screen
      const whole = Math.min(w / Math.max((x1 - x0) * 1.3, 1), h / Math.max((y1 - y0) * 1.3, 1))
      const s = Math.min(Math.min(w, h) / 18000, whole)
      setView({ s, tx: left + w / 2 - ((x0 + x1) / 2) * s, ty: top + h / 2 - ((y0 + y1) / 2) * s })
      moved.current = true
      setHot(i)
      setPicked(i)
    },
    [geo, free],
  )

  // drag to pan: the pointer is held only once it moves, so a click still lands on its room
  const drag = useRef<{ x: number; y: number; from: View; moved: boolean } | null>(null)
  const dragged = useRef(false)
  const [dragging, setDragging] = useState(false)
  const release = () => {
    dragged.current = !!drag.current?.moved
    drag.current = null
    setDragging(false)
  }
  // wheel to zoom at the pointer; React's own wheel listener can't stop the page from scrolling
  useEffect(() => {
    const el = map.current
    if (!el) return
    const zoom = (e: WheelEvent) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const mx = e.clientX - rect.left, my = e.clientY - rect.top
      const by = Math.exp(-e.deltaY * 0.0015)
      moved.current = true
      setView((v) => ({ s: v.s * by, tx: mx - (mx - v.tx) * by, ty: my - (my - v.ty) * by }))
    }
    el.addEventListener('wheel', zoom, { passive: false })
    return () => el.removeEventListener('wheel', zoom)
  }, [])

  // the same by keyboard: arrows move the map, plus and minus zoom at its middle
  const steer = (e: KeyboardEvent) => {
    const el = map.current
    if (!el || e.metaKey || e.ctrlKey || e.altKey) return
    const step = 80
    const by = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key]
    const zoom = { '+': 1.25, '=': 1.25, '-': 0.8 }[e.key]
    if (by) setView((v) => ({ s: v.s, tx: v.tx + by[0], ty: v.ty + by[1] }))
    else if (zoom) setView((v) => ({ s: v.s * zoom, tx: el.clientWidth / 2 - (el.clientWidth / 2 - v.tx) * zoom, ty: el.clientHeight / 2 - (el.clientHeight / 2 - v.ty) * zoom }))
    else return
    moved.current = true
    e.preventDefault()
  }

  const { tip, show, move, hide } = useTip(wrap)
  const hover = useMemo<Hover>(() => ({ over: show, move, out: hide }), [show, move, hide])
  const clickRoom = useCallback((i: number) => !dragged.current && focus(i), [focus])

  return (
    <div className={`work${details ? '' : ' noside'}`}>
      <div className="mapwrap" ref={wrap}>
        <svg
          ref={map}
          className={`map${dragging ? ' dragging' : ''}`}
          role="group"
          tabIndex={0}
          aria-label="Layout map. Arrow keys move it, plus and minus zoom. The rooms are listed under it."
          onKeyDown={steer}
          onPointerDown={(e) => {
            e.preventDefault()
            dragged.current = false
            drag.current = { x: e.clientX, y: e.clientY, from: view, moved: false }
          }}
          onPointerMove={(e) => {
            const d = drag.current
            if (!d) return
            const dx = e.clientX - d.x, dy = e.clientY - d.y
            if (!d.moved && Math.abs(dx) + Math.abs(dy) <= 3) return
            if (!d.moved) {
              d.moved = true
              moved.current = true
              e.currentTarget.setPointerCapture(e.pointerId)
              setDragging(true)
            }
            setView((v) => ({ s: v.s, tx: d.from.tx + dx, ty: d.from.ty + dy }))
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onPointerLeave={() => !drag.current?.moved && (drag.current = null)}
        >
          <g transform={`translate(${view.tx} ${view.ty}) scale(${view.s})`}>
            <Ground open={open} geo={geo} hot={hot} hover={hover} onRoom={clickRoom} />
          </g>
          <g transform={`translate(${view.tx} ${view.ty})`}>
            <Marks open={open} geo={geo} scale={view.s} layers={layers} labels={labels} hover={hover} />
          </g>
        </svg>
        {legend && <Legend open={open} layers={layers} onLayers={(next) => savePrefs({ layers: [...next] })} />}
        <div className="mapbar">
          <MapButton on={legend} title="Show or hide the layers" onClick={() => savePrefs({ legend: !legend })}>
            Layers
          </MapButton>
          <MapButton title="Zoom to the route" onClick={() => fit('route')}>
            Route
          </MapButton>
          <MapButton title="Show the whole layout" onClick={() => fit('all')}>
            Fit
          </MapButton>
          <MapButton title="Rotate the map 90°" onClick={() => savePrefs({ rot: (turns + 1) % 4 })}>
            ⟳
          </MapButton>
          <MapButton on={labels} title="Room names" onClick={() => savePrefs({ labels: !labels })}>
            Aa
          </MapButton>
          <MapButton on={cards} title="Draw the rooms in the route below the map" onClick={() => savePrefs({ cards: !cards })}>
            Cards
          </MapButton>
          <MapButton on={details} title="Show or hide the numbers" onClick={() => savePrefs({ side: !details })}>
            Details
          </MapButton>
        </div>
        {tip}
        <div aria-live="polite">
          {picked !== null && (
            <section className="picked" aria-label="Picked room">
              <button type="button" className="ghost" aria-label="Close the room's details" onClick={() => setPicked(null)}>
                ✕
              </button>
              <RoomTip open={open} geo={geo} i={picked} />
            </section>
          )}
        </div>
      </div>
      {details && (
        <aside className="side" aria-label="Numbers" tabIndex={0}>
          <Numbers open={open} />
        </aside>
      )}
      <Strip open={open} geo={geo} cards={cards} hot={hot} onHot={setHot} onRoom={focus} />
    </div>
  )
}

function MapButton({ on, title, onClick, children }: { on?: boolean; title: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={`ghost${on ? ' on' : ''}`} title={title} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  )
}

type GroundProps = { open: Opened; geo: MapGeometry; hot: number | null; hover: Hover; onRoom: (i: number) => void }
/** The rooms and the route, in map centimetres: panning and zooming only move the group they are in. */
const Ground = memo(function Ground({ open, geo, hot, hover, onRoom }: GroundProps) {
  const l = open.layout
  // big rooms first, so smaller ones stay on top; lower rooms first
  const rooms = useMemo(() => geo.rooms.filter((r) => r.walkable).sort((x, y) => y.area - x.area || x.z - y.z), [geo])
  const onRoute = useMemo(() => new Set([...l.r, l.a, l.b]), [l])
  const line = (points: Point[], key: string, look: object) => (
    <polyline key={key} points={points.map((p) => p.join(',')).join(' ')} vectorEffect="non-scaling-stroke" {...look} />
  )
  return (
    <>
      <g>
        {rooms.map((r) => {
          const on = onRoute.has(r.i)
          return (
            <g
              key={r.i}
              className={`room${hot === r.i ? ' hot' : ''}${geo.fragment?.room === r.i ? ' sun' : ''}`}
              opacity={(on ? 1 : 0.55) * (!r.real && r.area > 3.6e7 ? 0.6 : 1)}
              onPointerEnter={(e) => hover.over(e, <RoomTip open={open} geo={geo} i={r.i} />)}
              onPointerMove={hover.move}
              onPointerLeave={hover.out}
              onClick={() => onRoom(r.i)}
            >
              {r.floors.map((b, k) => (
                <path key={k} d={b.d} fill={shade(r.kind, b.share)} fillRule="evenodd" fillOpacity={r.real ? 0.95 : 0.7} />
              ))}
              <path
                className="rim"
                d={r.rim}
                fill="none"
                stroke={mix(KIND_COLOUR[r.kind], on ? 0.75 : 0.55)}
                strokeWidth={on ? 1.6 : 1}
                strokeOpacity={on ? 0.95 : 0.7}
                strokeDasharray={r.real ? undefined : '5 4'}
                vectorEffect="non-scaling-stroke"
              />
            </g>
          )
        })}
      </g>
      <g fill="none" strokeLinejoin="round" strokeLinecap="round" className="route">
        {geo.walked.map((p, k) => line(p, `under${k}`, { stroke: INK, strokeWidth: 6, strokeOpacity: 0.55 }))}
        {geo.walked.map((p, k) => line(p, `walk${k}`, { stroke: ROUTE, strokeWidth: 3, strokeDasharray: '0.1 7' }))}
        {geo.jumps.map((p, k) => line(p, `jump${k}`, { stroke: ROUTE, strokeWidth: 2, strokeDasharray: '10 8', strokeOpacity: 0.8 }))}
      </g>
    </>
  )
})

type MarksProps = { open: Opened; geo: MapGeometry; scale: number; layers: Set<string>; labels: boolean; hover: Hover }
/** Names, what the layout places, and the route's numbers: one size on screen at every zoom. */
const Marks = memo(function Marks({ open, geo, scale, layers, labels, hover }: MarksProps) {
  const l = open.layout
  // doors first, then pickups on top
  const placed = useMemo(() => {
    const shown = l.loc.map((loc, k) => ({ loc, at: geo.placed[k], key: GROUPS[loc[1]].key, k })).filter((o) => layers.has(o.key))
    return shown.sort((a, b) => Number(isDoor(b.key)) - Number(isDoor(a.key)))
  }, [l, geo, layers])
  if (!scale) return null
  const near = scale * 100 >= 1.1, mid = scale * 100 >= 0.3 // screen pixels per metre
  const size = near ? 15 : mid ? 11 : 0
  const on = ([x, y]: Point): Point => [x * scale, y * scale]
  const end = (i: number, of: 'start' | 'boss') => {
    if (i < 0) return null
    const [x, y] = on(geo.rooms[i].at)
    return <Mark of={of} x={x} y={y} size={near ? 22 : mid ? 18 : 14} />
  }
  return (
    <>
      {labels &&
        mid &&
        geo.rooms.map((r) => {
          // on rooms big enough to hold a name
          if (!r.walkable || Math.max(r.box[2] - r.box[0], r.box[3] - r.box[1]) * scale < 90) return null
          const [x, y] = on(r.at)
          return (
            <text key={r.i} className="lbl" x={x} y={y - 16} textAnchor="middle">
              {short(roomName(open, r.i))}
            </text>
          )
        })}
      {placed.map(({ loc: [room, group, cls, , , z, grapple], at, key, k }) => {
        const [x, y] = on(at)
        const { colour } = SYMBOLS[key]
        const over = (e: PointerEvent) =>
          hover.over(
            e,
            <>
              <h3>{GROUPS[group].label}</h3>
              <div>{open.biome.classes[cls]}</div>
              <div className="dim">{`${named(roomName(open, room))}${grapple ? ' · on a HookShotBonus spot' : ''} · height ${fmt(Math.round(z / 100))} m`}</div>
            </>,
          )
        const events = { onPointerEnter: over, onPointerMove: hover.move, onPointerLeave: hover.out }
        if (!size) return <circle key={k} className="icon" cx={x} cy={y} r={isDoor(key) ? 1.6 : 2.4} fill={colour} {...events} />
        return (
          <g key={k} className="icon" {...events}>
            {!!grapple && <circle cx={x} cy={y} r={size * 0.72} fill="none" stroke={colour} strokeWidth={1.3} strokeDasharray="2.5 2" />}
            <Mark of={key} x={x} y={y} size={isDoor(key) ? size * 0.9 : size} />
          </g>
        )
      })}
      {geo.fragment && (
        <Mark of="sunface" x={on(geo.fragment.at)[0]} y={on(geo.fragment.at)[1]} size={near ? 24 : mid ? 20 : 16} />
      )}
      {end(l.a, 'start')}
      {end(l.b, 'boss')}
      {mid &&
        routeOrder(l).map((i, k) => {
          // where the route first enters a room
          if (k === 0 || i === l.b) return null
          const [x, y] = on(geo.rooms[i].at)
          const w = k + 1 >= 10 ? 15 : 11
          return (
            <g key={i} className="stepno-g">
              <rect x={x - w / 2} y={y - 6.5} width={w} height={13} rx={2} fill={ROUTE} stroke={INK} strokeWidth={1} />
              <text className="stepno" x={x} y={y + 3.5} textAnchor="middle">
                {k + 1}
              </text>
            </g>
          )
        })}
    </>
  )
})

/** What the layout and the room's map put in a room. */
function RoomTip({ open, geo, i }: { open: Opened; geo: MapGeometry; i: number }) {
  const l = open.layout
  const name = roomName(open, i)
  const step = routeOrder(l).indexOf(i)
  const shape = roomShape(open, i)
  const c = roomContent(open, i)
  const placed = new Map<number, number>()
  for (const [room, group] of l.loc) if (room === i) placed.set(group, (placed.get(group) ?? 0) + 1)
  const inMap = Object.entries(c?.p ?? {}).map(([key, n]) => `${n} ${groupLabel(key)}`)
  const says = c && [
    c.lk && LOCK_SAYS[c.lk] + (c.lk === 'drawn' && c.lt ? ` (${c.lt})` : ''),
    c.e[1] > 0 && `${range(c.e[0], c.e[1])} enemy spawn points`,
    c.h[0] ? 'hazards' : c.h[1] ? 'hazards in some variants' : 'no hazards',
  ]
  return (
    <>
      {shape && (
        <div className="tipcard">
          <RoomCard shape={shape} kind={geo.rooms[i].kind} w={150} h={104} />
        </div>
      )}
      <h3>{nick(name) || name}</h3>
      {nick(name) && <div className="dim">{name}</div>}
      <div className="dim">{`${roomType(open, i) || 'room'} · room ${i}${step >= 0 ? ` · route step ${step + 1}` : ''} · height ${fmt(Math.round(geo.rooms[i].z / 100))} m`}</div>
      {geo.fragment?.room === i && <div>The sunface fragment's room</div>}
      {!geo.rooms[i].real && <div className="dim">No map mesh: drawn around its doors and pickups.</div>}
      {says && <div>{says.filter(Boolean).join(' · ')}</div>}
      {inMap.length > 0 && <div className="dim">{`In the room map: ${inMap.join(', ')}`}</div>}
      {c?.o && <div className="dim">{`Also: ${c.o}`}</div>}
      {placed.size > 0 && <div>{`Placed by the layout: ${[...placed].map(([group, n]) => `${n} ${GROUPS[group].label}`).join(', ')}`}</div>}
    </>
  )
}

function Legend({ open, layers, onLayers }: { open: Opened; layers: Set<string>; onLayers: (layers: Set<string>) => void }) {
  const n = new Map<number, number>()
  for (const [, group] of open.layout.loc) n.set(group, (n.get(group) ?? 0) + 1)
  const switches = (doors: boolean) =>
    GROUPS.map((g, k) => {
      if (isDoor(g.key) !== doors) return null
      const flip = (on: boolean) => {
        const next = new Set(layers)
        if (on) next.add(g.key)
        else next.delete(g.key)
        onLayers(next)
      }
      return (
        <label key={g.key} title={g.label}>
          <input type="checkbox" checked={layers.has(g.key)} onChange={(e) => flip(e.target.checked)} />
          <Pic of={g.key} />
          {g.label}
          <span className="n">{n.get(k) ?? 0}</span>
        </label>
      )
    })
  const rim = (of: string) => `1px solid ${mix(of, 0.6)}`
  return (
    <div className="legend">
      <h2 className="head">Doors</h2>
      {switches(true)}
      <h2 className="head">Placed by the layout</h2>
      {switches(false)}
      <div className="sep" />
      <div className="key">
        <Pic of="start" />
        start
      </div>
      <div className="key">
        <Pic of="boss" />
        boss
      </div>
      {open.layout.sun && (
        <div className="key">
          <Pic of="sunface" />
          sunface fragment's spot
        </div>
      )}
      <div className="key">
        <i className="dotline" />
        route, in the order a run enters the rooms
      </div>
      <h2 className="head">Rooms</h2>
      {KINDS.map(([kind, label, colour]) => (
        <div key={kind} className="kindkey">
          <i style={{ background: shade(kind, null), border: rim(colour) }} />
          {label}
        </div>
      ))}
      <div className="key">
        <span className="heightkey">
          {[0, 0.33, 0.66, 1].map((share) => (
            <i key={share} style={{ background: shade('room', share) }} />
          ))}
        </span>
        lighter where the floor is higher
      </div>
      <div className="key">rooms off the route are dimmed</div>
      <div className="key">
        <i style={{ background: `${shade('room', null)}b0`, border: `1px dashed ${mix(KIND_COLOUR.room, 0.6)}` }} />
        no map mesh: drawn around its doors and pickups
      </div>
    </div>
  )
}

type StripProps = { open: Opened; geo: MapGeometry; cards: boolean; hot: number | null; onHot: (i: number | null) => void; onRoom: (i: number) => void }
/** The route under the map, room by room in the order a run enters them. */
function Strip({ open, geo, cards, hot, onHot, onRoom }: StripProps) {
  const l = open.layout
  const steps = useMemo(() => {
    const order = routeOrder(l)
    return order.map((i, k) => {
      const into = k ? doorBetween(l, order[k - 1], i) : null
      const out = k + 1 < order.length ? doorBetween(l, i, order[k + 1]) : null
      const doors: CardDoor[] = []
      if (into) doors.push({ way: 'in', at: toRoom(l.g[i], into) })
      if (out) doors.push({ way: 'out', at: toRoom(l.g[i], out) })
      const pickups = l.loc.filter(([room, group]) => {
        const { key } = GROUPS[group]
        return room === i && key !== 'elites' && key !== 'other' && !isDoor(key)
      }).length
      const lock = roomContent(open, i)?.lk
      const sub = [lock && LOCK_SHORT[lock], pickups && `${pickups} pickup${pickups > 1 ? 's' : ''}`].filter(Boolean).join(' · ')
      return { i, name: roomName(open, i), jump: k > 0 && !into, doors, sub: sub || roomType(open, i) }
    })
  }, [open, l])
  return (
    <div className="strip" role="group" aria-label="The route, room by room">
      {!steps.length && <div className="count">No route: this layout has no boss room and no key rooms.</div>}
      {steps.map(({ i, name, jump, doors, sub }, k) => (
        <button
          key={i}
          type="button"
          className={['step', jump && 'tele', cards && 'card', hot === i && 'hot'].filter(Boolean).join(' ')}
          title={named(name)}
          onClick={() => onRoom(i)}
          onMouseEnter={() => onHot(i)}
          onMouseLeave={() => onHot(null)}
        >
          <span className="k">{k + 1}</span>
          {cards && (
            <span className="pic">
              <RoomCard shape={roomShape(open, i)} kind={geo.rooms[i].kind} doors={doors} w={132} h={92} />
            </span>
          )}
          <span className="nm">{short(name)}</span>
          <span className="sub">{sub}</span>
        </button>
      ))}
    </div>
  )
}

function Numbers({ open }: { open: Opened }) {
  const { biome, layout: l } = open
  const { k, tw } = l
  const floorLock = (floor: string) => {
    const lock = biome.content[`${biome.names.indexOf(floor)}|${l.st}`]?.lk
    return lock ? ` · ${LOCK_SHORT[lock]}` : ''
  }
  return (
    <div className="stats">
      {l.sun && (
        <>
          <h2 className="head">Sunface run</h2>
          <Row label="To the fragment">{`${fmt(l.sun.to)} m`}</Row>
          {TRIPS.map((t) => {
            const m = metresOn(l.sun, t.key)
            const rank = rankOn(l.sun, t.key)
            return m === null ? null : (
              <Row key={t.key} label={t.label[0].toUpperCase() + t.label.slice(1)}>
                {`${fmt(m)} m${rank ? `, no. ${rank}` : ''}`}
              </Row>
            )
          })}
          <div className="other">
            Metres of each whole trip, door to door. A number is its place among the 50 shortest that SpeedrunKit 0.18.0 draws from. The room is always there, but the game can remove the fragment
            for the rest of the cycle.
          </div>
          <h2 className="head">Full route</h2>
        </>
      )}
      <Row label="Score">{fmt(k.score)}</Row>
      <Row label="Route rooms">{fmt(k.routeHops)}</Row>
      <Row label="Route metres">{fmt(k.routeMetres)}</Row>
      <Row label="Teleports">{fmt(k.teleports)}</Row>
      <Row label="Expected lockdowns">{(k.lockdownsExpected ?? 0).toFixed(2)}</Row>
      <Row label="Rooms to boss">{fmt(k.bossHops)}</Row>
      <Row label="Metres to boss">{fmt(k.bossMetres)}</Row>
      <Row label="Rooms">{fmt(k.rooms)}</Row>
      <Row label="Main-path rooms">{fmt(k.mainpath)}</Row>
      {l.ex.map(([room, rooms, metres]) => (
        <Row key={room} label={`To ${short(roomName(open, room))}`}>{`${fmt(rooms)} rooms, ${fmt(metres)} m`}</Row>
      ))}
      {tw && (
        <>
          <h2 className="head">Central tower</h2>
          <Row label="Kind">{tw.k ? `${tw.k} (unchecked)` : '–'}</Row>
          {tw.f.map((floor, n) => (
            <Row key={n} label="Floor">{`${short(floor)}${floorLock(floor)}`}</Row>
          ))}
          {tw.z && (
            <>
              <Row label="Its doors">{`${fmt(Math.round(tw.z[0] / 100))}–${fmt(Math.round(tw.z[1] / 100))} m up`}</Row>
              <Row label="Rise">{`${fmt(Math.round((tw.z[1] - tw.z[0]) / 100))} m`}</Row>
            </>
          )}
          <div className="other">
            Fast or slow is read from the lower floor: CI_CentralTower_Floor_05 has 6 grapple hooks and a floater, Floor_06 has 1 and 1. Not checked in game. The climb's rooms count with the
            route's; route metres don't count the climb.
          </div>
        </>
      )}
      <h2 className="head">{`On the ${l.sun ? 'full ' : ''}route / in the whole layout`}</h2>
      {countRows(k.route, k.layout).map(([label, text]) => (
        <Row key={label} label={label}>
          {text}
        </Row>
      ))}
      {l.via && <div className="other">{`Route via: ${l.via}`}</div>}
      {k.routeOther && <div className="other">{`On the route also: ${k.routeOther}`}</div>}
    </div>
  )
}
