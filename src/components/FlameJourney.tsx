import { flameLook } from '../lib/flameLook'
import { FLAME_STAGES } from '../lib/streakShare'
import { StreakFlame } from './StreakFlame'
import { cx } from './ui'

/** Each stage's flame is drawn a little bigger than the one before. */
const FIRST_PX = 20
const STEP_PX = 5

/** The flames still to come: day 1 to day 365, lit up to the learner's streak. */
export function FlameJourney({ streak, best }: { streak: number; best?: number }) {
  const next = FLAME_STAGES.find((days) => days > streak)
  return (
    <section className="mt-4 w-full max-w-[340px] rounded-2xl border-2 border-line bg-card px-3 py-3" aria-label="How your flame grows">
      <div className="flex justify-between text-[13px] font-bold text-mute">
        <span>Your flame grows every day</span>
        {best !== undefined && best > 0 && <span className="tnum">Best: {best}</span>}
      </div>
      <ol className="mt-2 flex items-end justify-between">
        {FLAME_STAGES.map((days, i) => {
          const reached = streak >= days
          return (
            <li key={days} className="flex w-14 flex-col items-center gap-1" aria-label={`${flameLook(days).stage}, day ${days}${reached ? ', reached' : ''}`}>
              <span className={cx(!reached && 'opacity-35 grayscale', days === next && 'animate-bob')}><StreakFlame streak={days} size={FIRST_PX + i * STEP_PX} plain /></span>
              <span className={cx('tnum text-[12px] font-black', reached ? 'text-ink' : days === next ? 'text-body' : 'text-faint')}>{days === 1 ? 'Day 1' : days}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
