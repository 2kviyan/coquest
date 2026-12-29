import type { CSSProperties } from 'react'
import { BOLT_EDGE, BOLT_FILL, BOLT_PATH, FLAME_INNER_PATH, FLAME_OUTER_PATH, boltAngle, emberSpot, flameLook, lickPlace } from '../lib/flameLook'
import { FlameIcon } from './icons'
import { cx } from './ui'

/** How far from the flame's centre the bolts sit, as a share of the flame size. */
const BOLT_REACH = 0.62
const SMALL_BOLT_REACH = 0.42
const BOLT_SHARE = 0.3
const MIN_BOLT_PX = 8
const BOLT_STAGGER_S = 0.37
/** Lightning crackles: where they sit, how big they are, and how their flicker is staggered. */
const CRACKLE_REACH = 0.58
const CRACKLE_HEIGHT = 0.18
const CRACKLE_STAGGER_S = 0.23
const CRACKLE_BASE_S = 1.3
const CRACKLE_SPREAD_S = 0.45
const CRACKLE_PATH = 'M6 0 L2.5 8 L8 10.5 L3.5 18 L7 24'

/** Small zig-zags of lightning flickering around the flame, more of them as the streak grows. */
function Crackles({ count, px, color }: { count: number; px: number; color: string }) {
  const height = Math.round(px * CRACKLE_HEIGHT)
  const width = Math.round(height / 2)
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const angle = (i * 2 * Math.PI) / count - Math.PI / 2 + 0.4
        const style: CSSProperties = {
          width,
          height,
          left: `calc(50% + ${Math.cos(angle) * px * CRACKLE_REACH}px - ${width / 2}px)`,
          top: `calc(50% + ${Math.sin(angle) * px * CRACKLE_REACH}px - ${height / 2}px)`,
          transform: `rotate(${(angle * 180) / Math.PI + 90}deg)`,
          animationDelay: `${i * CRACKLE_STAGGER_S}s`,
          animationDuration: `${CRACKLE_BASE_S + (i % 3) * CRACKLE_SPREAD_S}s`,
          filter: `drop-shadow(0 0 4px ${color})`,
        }
        return (
          <svg key={i} viewBox="0 0 10 24" className="flame-crackle pointer-events-none absolute" style={style} aria-hidden="true">
            <path d={CRACKLE_PATH} stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
        )
      })}
    </>
  )
}

/** The flame flickers faster as it grows. */
const FLICKER_S = 1.5
const FLICKER_GAIN_S = 0.6
const LICK_STAGGER_S = 0.21
/** Embers: how wide they spread and how high they rise, as shares of the flame size. */
const EMBER_SPREAD = 0.62
const EMBER_RISE = 0.75
const EMBER_BASE_PX = 4
const EMBER_LOOP_S = 1.7

/** Sparks that lift off the flame and burn out, more of them as the streak grows. */
function Embers({ count, px, colors }: { count: number; px: number; colors: readonly string[] }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const [a, b, c] = emberSpot(i)
        const dot = EMBER_BASE_PX + Math.round(b * 5)
        const style = {
          width: dot,
          height: dot,
          left: `calc(50% + ${(a - 0.5) * px * EMBER_SPREAD}px)`,
          background: colors[i % colors.length],
          animationDelay: `-${c * 2 * EMBER_LOOP_S}s`,
          animationDuration: `${EMBER_LOOP_S + b}s`,
          '--sway': `${(b - 0.5) * px * 0.5}px`,
          '--rise': `${-px * (EMBER_RISE + a * 0.5)}px`,
        } as CSSProperties
        return <span key={i} className="flame-ember pointer-events-none absolute bottom-[35%] rounded-full" style={style} aria-hidden="true" />
      })}
    </>
  )
}

interface Props {
  streak: number
  size: number
  /** Let the flame grow with the streak and show every bolt (big displays). Small displays keep their size and show one bolt. */
  grow?: boolean
  /** Hide the bolts, e.g. in the week strip. */
  plain?: boolean
  className?: string
}

/**
 * The streak flame, evolving with the streak: bigger every day, with more side flames and embers. From day 7 it changes
 * colour and crackles with more and more lightning, up to 365 days.
 */
export function StreakFlame({ streak, size, grow = false, plain = false, className }: Props) {
  if (streak <= 0) return <FlameIcon size={size} muted className={className} />
  const look = flameLook(streak)
  const px = Math.round(size * (grow ? look.scale : 1))
  const bolts = plain ? 0 : grow ? look.bolts : Math.min(look.bolts, 1)
  const bolt = Math.max(MIN_BOLT_PX, Math.round(px * BOLT_SHARE))

  return (
    <span className={cx('relative inline-flex shrink-0', className)} style={{ width: px, height: px }} role="img" aria-label={`${look.stage}: ${streak}-day streak`}>
      {grow && (
        <span className="flame-aura pointer-events-none absolute -inset-[20%] rounded-full" style={{ background: `radial-gradient(circle, ${look.outer}66 0%, transparent 62%)` }} aria-hidden="true" />
      )}
      <svg viewBox="0 0 32 32" width={px} height={px} className="streak-flicker relative" style={{ overflow: 'visible', animationDuration: `${FLICKER_S - look.growth * FLICKER_GAIN_S}s` }} aria-hidden="true">
        {grow && Array.from({ length: look.licks }, (_, i) => {
          const { x, scale } = lickPlace(i)
          return (
            <g key={i} transform={`translate(${16 + x} 27) scale(${scale}) translate(-16 -27)`}>
              <path className="streak-lick" style={{ animationDelay: `-${i * LICK_STAGGER_S}s` }} d={FLAME_OUTER_PATH} fill={look.outer} opacity="0.8" />
            </g>
          )
        })}
        <path d={FLAME_OUTER_PATH} fill={look.outer} />
        <path d={FLAME_INNER_PATH} fill={look.inner} />
      </svg>
      {grow && <Embers count={look.embers} px={px} colors={[look.outer, look.inner, '#FFFFFF']} />}
      {grow && look.crackles > 0 && <Crackles count={look.crackles} px={px} color={look.outer} />}
      {Array.from({ length: bolts }, (_, i) => {
        const angle = grow ? boltAngle(i, bolts) : Math.PI / 4
        const reach = grow ? BOLT_REACH : SMALL_BOLT_REACH
        const style: CSSProperties = {
          width: bolt,
          height: bolt,
          left: `calc(50% + ${Math.cos(angle) * px * reach}px - ${bolt / 2}px)`,
          top: `calc(50% + ${Math.sin(angle) * px * reach}px - ${bolt / 2}px)`,
          animationDelay: `${i * BOLT_STAGGER_S}s`,
        }
        return (
          <svg key={i} viewBox="0 0 32 32" className="bolt-zap absolute" style={style} aria-hidden="true">
            <path d={BOLT_PATH} fill={BOLT_FILL} stroke={BOLT_EDGE} strokeWidth="1.4" strokeLinejoin="round" />
          </svg>
        )
      })}
    </span>
  )
}
