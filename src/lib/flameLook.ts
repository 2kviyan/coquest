/**
 * Flame evolution: how the streak flame (and its background) looks at each streak length.
 * It grows a little every day from day 2, with more side flames and embers. Up to 6 days it is orange;
 * from day 7 it crackles with
 * lightning that builds up all the way to 365 days, and cools from orange through violet to blue.
 * The streak background is always blue, deepening as the streak grows.
 */

/** Shapes shared by the on-screen flame and the story card (32 x 32 box). */
export const FLAME_OUTER_PATH = 'M16 3c1 4.5 8 8 8 15.5A8.3 8.3 0 0 1 16 27a8.3 8.3 0 0 1-8-8.5c0-3 1.4-5.2 3-7 .6 1.6 1.4 2.6 2.6 3.2C13.2 10.6 14 6.5 16 3z'
export const FLAME_INNER_PATH = 'M16 15.5c2 2 3.6 3.5 3.6 5.7a3.6 3.6 0 0 1-7.2 0c0-2.2 1.6-3.7 3.6-5.7z'
export const BOLT_PATH = 'M18.5 3 7 18h7l-1.5 11L25 13.5h-7.3z'
export const BOLT_FILL = '#FFE14D'
export const BOLT_EDGE = '#E5A400'

/** Three evenly scattered numbers (0..1) for ember i: fixed, so embers never jump about between renders. */
export const emberSpot = (i: number): [number, number, number] => [(i * 0.7549 + 0.2) % 1, (i * 0.5698 + 0.6) % 1, (i * 0.4142) % 1]

/** Where side flame i sits, in the 32 x 32 box: left and right in turn, smaller further out. */
export const lickPlace = (i: number): { x: number; scale: number } => {
  const step = Math.floor(i / 2)
  return { x: (i % 2 ? 1 : -1) * (6 + step * 3.6), scale: 0.62 - step * 0.13 }
}

/** Where bolt i of n sits around the flame, as an angle in radians (spread over the top and sides). */
export const boltAngle = (i: number, n: number): number => {
  const start = -Math.PI * 1.05
  const end = Math.PI * 0.05
  return n <= 1 ? -Math.PI / 4 : start + ((end - start) * i) / (n - 1)
}

/** The streak where the flame starts to evolve. */
export const EVOLVE_FROM = 7
/** The streak with the biggest, bluest flame. */
export const MAX_FLAME_DAYS = 365
/** How much bigger the flame is at MAX_FLAME_DAYS than a normal one. */
const MAX_EXTRA_SCALE = 1.2
/** Embers rising from the flame: a few on day 1, up to MAX_EMBERS at 365 days. */
const MIN_EMBERS = 5
const MAX_EMBERS = 30
/** Smaller flames burning beside the main one, by streak. */
const LICK_STEPS: ReadonlyArray<readonly [days: number, licks: number]> = [[100, 6], [14, 4], [3, 2]]
/** Lightning crackles around the flame: one on day 7, up to MAX_CRACKLES at 365 days. */
const MAX_CRACKLES = 8
/** How far along the colour path the flame jumps on day 7, so the change is visible straight away. */
const FIRST_STEP = 0.08
/** Where the colour reaches the violet and blue stops (see OUTER_STOPS). */
const VIOLET_FROM = 110
const BLUE_FROM = 238

/** Flame colours along the way from normal fire to the bluest flame. */
const OUTER_STOPS = ['#FF9600', '#A764FF', '#4C7DFF', '#1E4FFF'] as const
const INNER_STOPS = ['#FFC800', '#E6D4FF', '#BFE0FF', '#A8F0FF'] as const
/** Streak background (top, middle, bottom): always blue, from bright sky blue to deep electric navy. */
const SKY_TOP = ['#5AB4FF', '#3D8BFF', '#2F6BFF'] as const
const SKY_MID = ['#2470E8', '#1A55D9', '#1440D8'] as const
const SKY_BOTTOM = ['#17398F', '#0F2A7A', '#081A5E'] as const

/** Lightning bolts by streak: one on day 7, more as it grows. */
const BOLT_STEPS: ReadonlyArray<readonly [days: number, bolts: number]> = [[365, 7], [250, 6], [180, 5], [100, 4], [30, 3], [14, 2], [7, 1]]

export interface FlameLook {
  /** True from EVOLVE_FROM days: the flame has started to change. */
  evolved: boolean
  /** 0 at EVOLVE_FROM days and below, rising to 1 at MAX_FLAME_DAYS. */
  heat: number
  /** 0 on day 1, rising to 1 at MAX_FLAME_DAYS: quick at first, so each early day looks different. */
  growth: number
  scale: number
  /** Smaller flames beside the main one. */
  licks: number
  /** Embers rising from the flame. */
  embers: number
  outer: string
  inner: string
  bolts: number
  /** Small lightning crackles flickering around the flame, from day 7. */
  crackles: number
  /** Story-card background gradient, top to bottom. */
  sky: readonly [string, string, string]
  /** Short name for the stage, used for screen readers. */
  stage: string
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const rgbToHex = (rgb: readonly number[]): string => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`.toUpperCase()

/** Mixes along a list of colour stops; t runs 0..1 across the whole list. */
export const mixStops = (stops: readonly string[], t: number): string => {
  const span = (stops.length - 1) * clamp01(t)
  const i = Math.min(Math.floor(span), stops.length - 2)
  const local = span - i
  const a = hexToRgb(stops[i])
  const b = hexToRgb(stops[i + 1])
  return rgbToHex(a.map((c, k) => c + (b[k] - c) * local))
}

const stageName = (streak: number): string => {
  if (streak >= MAX_FLAME_DAYS) return 'Blue legend flame'
  if (streak >= BLUE_FROM) return 'Blue flame'
  if (streak >= VIOLET_FROM) return 'Violet flame'
  if (streak >= EVOLVE_FROM) return 'Charged flame'
  return 'Flame'
}

const growthAt = (streak: number): number => (streak <= 1 ? 0 : clamp01(Math.log(streak) / Math.log(MAX_FLAME_DAYS)))

export const flameLook = (streak: number): FlameLook => {
  const growth = growthAt(streak)
  const heat = streak < EVOLVE_FROM ? 0 : clamp01((streak - EVOLVE_FROM) / (MAX_FLAME_DAYS - EVOLVE_FROM))
  const tint = streak < EVOLVE_FROM ? 0 : FIRST_STEP + heat * (1 - FIRST_STEP)
  return {
    evolved: streak >= EVOLVE_FROM,
    heat,
    growth,
    scale: 1 + growth * MAX_EXTRA_SCALE,
    licks: LICK_STEPS.find(([days]) => streak >= days)?.[1] ?? 0,
    embers: streak <= 0 ? 0 : Math.round(MIN_EMBERS + growth * (MAX_EMBERS - MIN_EMBERS)),
    outer: mixStops(OUTER_STOPS, tint),
    inner: mixStops(INNER_STOPS, tint),
    bolts: BOLT_STEPS.find(([days]) => streak >= days)?.[1] ?? 0,
    crackles: streak < EVOLVE_FROM ? 0 : 1 + Math.round(heat * (MAX_CRACKLES - 1)),
    sky: [mixStops(SKY_TOP, heat), mixStops(SKY_MID, heat), mixStops(SKY_BOTTOM, heat)],
    stage: stageName(streak),
  }
}
