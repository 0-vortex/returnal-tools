import { type PointerEvent, type ReactNode, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CopyButton, Frame, Row } from '~/layout-viewer/Frame'
import { useHash } from '~/layout-viewer/browser'
import { COUNTS, GROUPS, KIND_COLOUR, bandsOf, countRows, fitFloor, floorPath, fmt, groupLabel, isDoor, kindOf, mix, named, range, shade, toRoom } from '~/layout-viewer/rooms'
import { Mark } from '~/layout-viewer/symbols'
import { useTip } from '~/layout-viewer/useTip'
import { RatingButtons } from './RatingButtons'
import { TOWER_ABOUT } from './about'
import { CARD, type Opened, type Spot, arrange, climbOf, metresUp, openLayout, roomContent, roomName, roomType, sideOf } from './file'
import { LIST_URL, mapUrl } from './links'
import { type LayoutMark, PHASE_LABEL, RATED_AS, type Rating, type Ratings, layoutKey, layoutText, roomRating, scoreOf, short, signed, useRatings } from './ratings'

const AMBER = '#ffb547'
const RATING_COLOUR: Record<Rating, string> = { '': 'var(--edge)', fast: '#4be38d', slow: '#f0a35c', x: '#ff6b6b' }

/** One Tower layout seen from the side; the address names it (#c=file&i=index). The Tower's rooms are stacked almost on
 * one spot and rise up to about 2 km, so a top view would pile them up: here the climb is a column of room cards. */
export function TowerMapPage() {
  const address = useHash()
  const [open, setOpen] = useState<Opened | null>(null)
  const [problem, setProblem] = useState('')
  const { ratings, set } = useRatings()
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
  useEffect(() => {
    document.title = open ? `${open.layout.s} · Tower ${PHASE_LABEL[open.phase]} · Returnal` : 'Returnal Tower of Sisyphus layout'
  }, [open])

  return (
    <Frame
      here="tower"
      className="mappage towermap"
      about={TOWER_ABOUT}
    >
      <div className="title">
        {open ? (
          <Title open={open} ratings={ratings} />
        ) : (
          <>
            <span className="meta">{problem || 'Loading…'}</span> {problem && <a href={LIST_URL}>Back to the list</a>}
          </>
        )}
      </div>
      {open && <TowerMap key={address} open={open} ratings={ratings} set={set} />}
    </Frame>
  )
}

function climbScore(open: Opened, ratings: Ratings) {
  const climb = climbOf(open.layout)
  return scoreOf(ratings, climb.map((i) => roomName(open, i)), climb.map((i) => roomType(open, i)))
}

function Title({ open, ratings }: { open: Opened; ratings: Ratings }) {
  const l = open.layout
  const key = layoutKey(open.file, l.i)
  const forDiscord = () => {
    const counts = COUNTS.filter((c) => !/_(min|max)$/.test(c.key) && l.k.route[c.key]).map((c) => `${l.k.route[c.key]} ${c.label}`).join(', ')
    return layoutText({
      phase: open.phase,
      seed: l.s,
      index: l.i,
      gameFile: l.f,
      folder: l.st,
      variant: l.v,
      templates: l.t,
      names: l.n.map((_, i) => roomName(open, i)),
      climb: climbOf(l),
      side: sideOf(open),
      metres: l.climb,
      counts: counts && `on the climb: ${counts}`,
      score: climbScore(open, ratings),
      mark: ratings.marks[key] ?? '',
      note: ratings.notes[key] ?? '',
      url: new URL(mapUrl(open.file, l.i), window.location.href).href,
    })
  }
  return (
    <>
      <h1 className="seed">{l.s}</h1>
      <span className="badge">{PHASE_LABEL[open.phase]}</span>
      <span className="meta">{`${l.t} · folder ${l.st} · file ${l.f} #${l.i}`}</span>
      <span className="spacer" />
      <CopyButton text={() => String(l.s)}>Copy seed</CopyButton>
      <CopyButton text={forDiscord} title="What you see, then the data needed to find and force this layout later">
        Copy for Discord
      </CopyButton>
      <CopyButton text={() => window.location.href}>Copy link</CopyButton>
    </>
  )
}

type SetRating = ReturnType<typeof useRatings>['set']

function TowerMap({ open, ratings, set }: { open: Opened; ratings: Ratings; set: SetRating }) {
  const [picked, setPicked] = useState<number | null>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const { tip, show, move, hide } = useTip(wrap)
  const { climb, at, partner, stepX, width, height } = useMemo(() => arrange(open), [open])
  const over = useCallback((e: PointerEvent, i: number) => show(e, <RoomTip open={open} i={i} />), [open, show])
  const l = open.layout
  const spot = (i: number) => at.get(i)!

  return (
    <div className="work">
      <div className="climbwrap" ref={wrap}>
        <svg className="climb" role="group" aria-label="The climb, from the start room up to the boss. Pick a room to rate it." viewBox={`0 0 ${width} ${height}`} width={width} height={height}>
          {climb.slice(1).map((i, k) => (
            <line key={i} x1={spot(climb[k]).x + 20} y1={spot(climb[k]).y} x2={spot(i).x + 20} y2={spot(i).y + CARD.h} stroke={AMBER} strokeWidth={3} strokeLinecap="round" />
          ))}
          {climb.map((i, k) => (
            <g key={i}>
              <circle cx={stepX} cy={spot(i).y + CARD.h / 2} r={11} fill={AMBER} />
              <text className="stepno" x={stepX} y={spot(i).y + CARD.h / 2 + 4} textAnchor="middle">
                {k + 1}
              </text>
            </g>
          ))}
          {[...partner].map(([i, beside]) => (
            <line
              key={i}
              x1={spot(beside).x + CARD.w}
              y1={spot(beside).y + CARD.h / 2}
              x2={spot(i).x}
              y2={spot(i).y + CARD.h / 2}
              stroke="var(--mist)"
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
          ))}
          {[...at].map(([i, p]) => (
            <TowerRoom
              key={i}
              open={open}
              i={i}
              at={p}
              role={i === l.a ? 'start' : i === l.b ? 'boss' : ''}
              rating={roomRating(ratings, roomName(open, i), roomType(open, i))}
              hot={picked === i}
              onOver={over}
              onMove={move}
              onOut={hide}
              onPick={setPicked}
            />
          ))}
        </svg>
        {tip}
      </div>
      <aside className="side" aria-label="Your marks and the numbers">
        <Yours open={open} ratings={ratings} set={set} />
        <div className="yours" aria-live="polite">
          <PickedRoom open={open} i={picked} ratings={ratings} set={set} />
        </div>
        <Numbers open={open} />
      </aside>
    </div>
  )
}

type RoomProps = {
  open: Opened
  i: number
  at: Spot
  role: string
  rating: Rating
  hot: boolean
  onOver: (e: PointerEvent, i: number) => void
  onMove: (e: PointerEvent) => void
  onOut: () => void
  onPick: (i: number) => void
}
/** One room as a card: its floor from above, lighter where higher, and what the layout places in it. */
const TowerRoom = memo(function TowerRoom({ open, i, at, role, rating, hot, onOver, onMove, onOut, onPick }: RoomProps) {
  const l = open.layout
  const name = roomName(open, i), type = roomType(open, i)
  const kind = kindOf(type, name, roomContent(open, i)?.lk, role)
  const drawn = useMemo(() => {
    const shape = open.shapes[l.n[i]]
    const bands = shape ? bandsOf(shape) : []
    const placed = l.loc.filter(([room]) => room === i).map(([, group, , x, y]) => ({ key: GROUPS[group].key, at: toRoom(l.g[i], [x, y]) }))
    const box = { x: 10, y: 34, w: CARD.w - 18, h: CARD.h - 42 }
    // a room with no map mesh is a box around what is placed in it
    const place = fitFloor(bands, bands.length ? [] : placed.map((p) => p.at), box, 0.06)
    if (!place) return null
    return {
      box,
      floors: bands.map((b) => ({ d: floorPath(b.loops, place), share: b.share })),
      placed: placed.filter((p) => p.key !== 'other' && !isDoor(p.key)).map((p) => ({ key: p.key, at: place(p.at[0], p.at[1]) })),
    }
  }, [open, l, i])
  const rim = mix(KIND_COLOUR[kind], 0.6)
  return (
    <g
      className={`troom${hot ? ' hot' : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={hot}
      aria-label={[short(name), type, `${fmt(metresUp(open, i))} m up`, RATED_AS[rating]].filter(Boolean).join(', ')}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        onPick(i)
      }}
      transform={`translate(${at.x},${at.y})`}
      onPointerEnter={(e) => onOver(e, i)}
      onPointerMove={onMove}
      onPointerLeave={onOut}
      onClick={() => onPick(i)}
    >
      <rect className="tbox" x={0} y={0} width={CARD.w} height={CARD.h} rx={6} fill="var(--slate)" stroke={RATING_COLOUR[rating]} strokeWidth={rating ? 2 : 1} />
      {drawn ? (
        <>
          {drawn.floors.map((b, k) => (
            <path key={k} d={b.d} fill={shade(kind, b.share)} fillRule="evenodd" stroke={rim} strokeWidth={1} />
          ))}
          {!drawn.floors.length && <rect x={drawn.box.x} y={drawn.box.y} width={drawn.box.w} height={drawn.box.h} fill="none" stroke={rim} strokeDasharray="4 3" />}
          {drawn.placed.map((p, k) => (
            <Mark key={k} of={p.key} x={p.at[0]} y={p.at[1]} size={13} />
          ))}
        </>
      ) : (
        <text x={CARD.w / 2} y={CARD.h / 2 + 6} textAnchor="middle" fill="var(--mist)" fontSize={12}>
          no map mesh
        </text>
      )}
      <rect x={0} y={0} width={5} height={CARD.h} rx={2} fill={KIND_COLOUR[kind]} />
      <text className="tname" x={12} y={15}>
        {short(name)}
      </text>
      <text className="ttype" x={12} y={28}>
        {`${type} · ${fmt(metresUp(open, i))} m up`}
      </text>
      {rating && (
        <text className={`trate r-${rating}`} x={CARD.w - 8} y={CARD.h - 6} textAnchor="end">
          {RATED_AS[rating]}
        </text>
      )}
    </g>
  )
})

/** What the layout and the room's map put in a room. */
function roomLines(open: Opened, i: number) {
  const c = roomContent(open, i)
  const lines: string[] = []
  if (c?.lk) lines.push(`Locks down: ${c.lk}${c.lt ? ` (${c.lt})` : ''}`)
  if (c?.e?.length) lines.push(`Enemy spawn points: ${range(c.e[0], c.e[1])}`)
  if (c?.h?.[1]) lines.push(`Hazards: ${range(c.h[0], c.h[1])}`)
  const inMap = Object.entries(c?.p ?? {}).map(([key, n]) => `${n} ${groupLabel(key)}`)
  if (inMap.length) lines.push(`In the room map: ${inMap.join(', ')}`)
  const placed = new Map<number, number>()
  for (const [room, group] of open.layout.loc) if (room === i) placed.set(group, (placed.get(group) ?? 0) + 1)
  if (placed.size) lines.push(`Placed by the layout: ${[...placed].map(([group, n]) => `${n} ${GROUPS[group].label}`).join(', ')}`)
  return lines
}
function RoomTip({ open, i }: { open: Opened; i: number }) {
  return (
    <>
      <h3>{named(roomName(open, i))}</h3>
      <div className="dim">{`${roomType(open, i)} · room ${i} · ${fmt(metresUp(open, i))} m up`}</div>
      {roomLines(open, i).map((x) => (
        <div key={x}>{x}</div>
      ))}
    </>
  )
}

/** The visitor's mark and note on this layout, and its rating. */
function Yours({ open, ratings, set }: { open: Opened; ratings: Ratings; set: SetRating }) {
  const key = layoutKey(open.file, open.layout.i)
  const mark = ratings.marks[key]
  const score = climbScore(open, ratings)
  const button = (value: LayoutMark, text: ReactNode) => (
    <button type="button" className={`rate${mark === value ? ' on' : ''}`} aria-pressed={mark === value} onClick={() => set('marks', key, mark === value ? '' : value)}>
      {text}
    </button>
  )
  return (
    <div className="yours">
      <h2 className="head">Your marks</h2>
      <Row label="This layout">
        <span className="rates">
          {button('pick', '★ pick')}
          {button('reject', '✕ reject')}
        </span>
      </Row>
      <Row label="Rating of its climb">{score === null ? 'has an excluded room' : signed(score)}</Row>
      <Note note={ratings.notes[key] ?? ''} onNote={(note) => set('notes', key, note)} />
    </div>
  )
}
/** Kept when the box is left or Enter is pressed. */
function Note({ note, onNote }: { note: string; onNote: (note: string) => void }) {
  const [text, setText] = useState(note)
  useEffect(() => setText(note), [note])
  const keep = () => text.trim() !== note && onNote(text.trim())
  return (
    <input
      type="text"
      placeholder="A note for this layout"
      aria-label="Note"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={keep}
      onKeyDown={(e) => e.key === 'Enter' && keep()}
    />
  )
}

function PickedRoom({ open, i, ratings, set }: { open: Opened; i: number | null; ratings: Ratings; set: SetRating }) {
  if (i === null) return <div className="other">Pick a room to rate it.</div>
  const name = roomName(open, i), type = roomType(open, i)
  return (
    <div>
      <h2 className="head">{named(name)}</h2>
      <Row label="This room">
        <RatingButtons of={short(name)} value={ratings.rooms[name] ?? ''} onRate={(v) => set('rooms', name, v)} />
      </Row>
      <Row label={`Every ${type} room`}>
        <RatingButtons of={`every ${type} room`} value={ratings.types[type] ?? ''} onRate={(v) => set('types', type, v)} />
      </Row>
      {roomLines(open, i).map((x) => (
        <div key={x} className="other">
          {x}
        </div>
      ))}
    </div>
  )
}

function Numbers({ open }: { open: Opened }) {
  const l = open.layout
  const climb = climbOf(l)
  const types = new Map<string, number>()
  for (const i of climb) types.set(roomType(open, i), (types.get(roomType(open, i)) ?? 0) + 1)
  return (
    <div className="stats">
      <h2 className="head">The climb</h2>
      <Row label="Rooms">{fmt(climb.length)}</Row>
      <Row label="Metres up">{fmt(l.climb)}</Row>
      <Row label="All rooms">{fmt(l.k.rooms)}</Row>
      <h2 className="head">Room types on the climb</h2>
      {[...types]
        .sort((a, b) => b[1] - a[1])
        .map(([type, n]) => (
          <Row key={type} label={type}>
            {fmt(n)}
          </Row>
        ))}
      <h2 className="head">On the climb / in the whole layout</h2>
      {countRows(l.k.route, l.k.layout).map(([label, text]) => (
        <Row key={label} label={label}>
          {text}
        </Row>
      ))}
      {l.via && <div className="other">{`Climb: ${l.via}`}</div>}
    </div>
  )
}
