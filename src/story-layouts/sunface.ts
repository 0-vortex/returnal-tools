import type { Point } from '~/layout-viewer/rooms'

// The sunface run: SpeedrunKit 0.18.0's trips through a biome after the first Ophion kill, and where the fragments are.

/** A New Game+ layout's place among SpeedrunKit's 50 shortest for each trip (0: not one of them), the trips' metres
 * (-1: the biome has no such trip), and the metres to the fragment. Trips in the order of TRIPS. The map's data also has
 * each trip room by room, for the ones the layout is among the shortest for. */
export type Sunface = { r: number[]; m: number[]; to: number; w?: (number[] | null)[] }

export type Trip = 'fragment' | 'house-fragment' | 'house' | 'straight'
export const TRIPS: { key: Trip; label: string; title: string }[] = [
  { key: 'fragment', label: 'fragment', title: "start, the fragment's spot, then the way on" },
  { key: 'house-fragment', label: 'house + fragment', title: "start, the house, the fragment's spot, then the way on (Overgrown Ruins and Echoing Ruins)" },
  { key: 'house', label: 'house', title: 'start, the house, and in Echoing Ruins the way on (Overgrown Ruins and Echoing Ruins)' },
  { key: 'straight', label: 'straight on', title: 'start, then the way on: for a biome whose fragment you already have' },
]
export const isTrip = (text: string | null): text is Trip => TRIPS.some((t) => t.key === text)

const placeOf = (trip: Trip) => TRIPS.findIndex((t) => t.key === trip)
export const rankOn = (s: Sunface | undefined, trip: Trip) => s?.r[placeOf(trip)] || null
export const metresOn = (s: Sunface | undefined, trip: Trip) => {
  const m = s?.m[placeOf(trip)]
  return m === undefined || m < 0 ? null : m
}

export const roomsOn = (s: Sunface | undefined, trip: Trip) => s?.w?.[placeOf(trip)] ?? null

/** What the map draws as the route: the full route, as in every layout, or a trip. */
export type RouteOf = 'boss' | Trip
/** The routes a layout's map can draw, the trip it ranks best for first. */
export const routesOf = (s: Sunface | undefined): RouteOf[] => {
  const trips = TRIPS.map((t) => t.key).filter((key) => roomsOn(s, key))
  return [...trips.sort((a, b) => rankOn(s, a)! - rankOn(s, b)!), 'boss']
}

/** Each fragment's spot in its room, in the room's own centimetres. Crimson Wastes has one of its two rooms. */
export const SPOTS: Record<string, Point> = {
  AF_EyeOfTruth_00: [7100, 3400],
  CD_Desert_Env_03: [7655, -3990],
  CD_Desert_Env_04: [2635, -3050],
  CI_CentralTower_Base_00: [-238, 57600],
  SW_Hazard_00: [-4778, -1885],
  IC_BiomeExit_00: [735, 420],
  UR_EyeOfTruthPlatform_00: [-5400, -3200],
}
