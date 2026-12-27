import { memo, useMemo } from 'react'
import { type Kind, type Point, type Shape, KIND_COLOUR, bandsOf, fitFloor, floorPath, mix, shade } from './rooms'

/** Where the route comes in (green) or goes out (amber), in the room's own space. */
export type CardDoor = { way: 'in' | 'out'; at: Point }

type Props = {
  shape?: Shape | null
  /** Whether the shape has a label point: the biome and Tower files' do, the lists' don't. */
  labelled?: boolean
  kind: Kind
  doors?: CardDoor[]
  w: number
  h: number
}

/** A room's floor from above in its kind's colour, the same way up in every layout, so it can be recognised. */
export const RoomCard = memo(function RoomCard({ shape, labelled = true, kind, doors, w, h }: Props) {
  const drawn = useMemo(() => {
    const bands = shape ? bandsOf(shape, labelled) : []
    const at = doors ?? []
    const place = fitFloor(bands, at.map((d) => d.at), { x: 0, y: 0, w, h }, 0.07)
    if (!place) return null
    return {
      floors: bands.map((b) => ({ d: floorPath(b.loops, place), fill: shade(kind, b.share) })),
      doors: at.map((d) => ({ way: d.way, p: place(d.at[0], d.at[1]) })),
    }
  }, [shape, labelled, kind, doors, w, h])

  if (!drawn) {
    return (
      <svg width={w} height={h}>
        <text x={w / 2} y={h / 2} fill="var(--mist)" fontSize="12" textAnchor="middle">
          no map mesh
        </text>
      </svg>
    )
  }
  const rim = mix(KIND_COLOUR[kind], 0.6)
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {drawn.floors.map((f, k) => (
        <path key={k} d={f.d} fill={f.fill} fillRule="evenodd" stroke={rim} strokeWidth="1" />
      ))}
      {drawn.doors.map(({ way, p }) => (
        <circle key={way} cx={p[0].toFixed(1)} cy={p[1].toFixed(1)} r="4.5" fill={way === 'in' ? '#7dffa8' : '#ffb547'} stroke="#071012" strokeWidth="1.5" />
      ))}
    </svg>
  )
})
