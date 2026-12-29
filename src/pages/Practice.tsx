import { CalendarCheck, Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Mascot } from '../components/Mascot'
import { Monster } from '../components/Monster'
import { QuickPractice } from '../components/QuickPractice'
import { PuzzleIcon } from '../components/icons'
import { Bar, LinkButton, cx } from '../components/ui'
import { LANG_LABEL, allBosses } from '../content'
import { challengeForDay } from '../content/challenges'
import { DIFFICULTY_NAME, difficultyForLevel, puzzleStreak } from '../content/puzzles'
import { dayKey, parseDay } from '../lib/dates'
import { levelFromXp } from '../lib/gamification'
import { lessonsToRedo, nextBoss, weekOfXp } from '../lib/practice'
import type { UserState } from '../lib/types'
import { useApp } from '../state/AppContext'

const DEFAULT_COURSE = 'python'
/** A taste of the playground, shown on its card. */
const PLAY_SAMPLE = 'for i in range(3):\n    print("go")\n# go go go'

function Heading({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return <div className="mb-3 mt-8 flex items-baseline justify-between"><h2 className="text-lg font-extrabold text-ink">{children}</h2>{right}</div>
}

const LIST = 'divide-y-2 divide-line overflow-hidden rounded-2xl border-2 border-line bg-card'

function Task({ to, icon, title, body, done, quiet, action }: { to: string; icon: ReactNode; title: string; body: string; done?: boolean; quiet?: boolean; action: string }) {
  return (
    <li className="flex items-center gap-4 p-4">
      <span className="flex w-12 shrink-0 justify-center">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-bold leading-snug text-ink">{title}</span>
        <span className="block text-[14px] text-mute">{body}</span>
      </span>
      {done
        ? <Link to={to} aria-label={`${title}: done, open again`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ok text-white"><Check size={22} strokeWidth={3.5} /></Link>
        : <LinkButton to={to} variant={quiet ? 'secondary' : 'blue'}>{action}</LinkButton>}
    </li>
  )
}

/** The two things that change every day. */
function Today({ state, today }: { state: UserState; today: string }) {
  const puzzle = Boolean(state.puzzles[today]), daily = Boolean(state.daily[today])
  const challenge = challengeForDay(today)
  const run = puzzleStreak(state, today)
  const level = DIFFICULTY_NAME[difficultyForLevel(levelFromXp(state.xp))]
  return (
    <>
      <Heading right={<span className="tnum text-[15px] font-bold text-mute">{Number(puzzle) + Number(daily)} of 2 done</span>}>Today</Heading>
      <ul className={LIST}>
        <Task to="/puzzle" icon={<PuzzleIcon size={44} className={puzzle ? undefined : 'piece-rock'} />} title="Daily Puzzle" done={puzzle} action="Play"
          body={run > 1 ? `${run} days in a row` : `${LANG_LABEL[state.profile.language ?? DEFAULT_COURSE]}, ${level.toLowerCase()}`} />
        <Task to="/daily" icon={<CalendarCheck size={36} strokeWidth={2.2} className="text-blue" />} title={challenge.title} done={daily} action="Solve"
          body={`Daily challenge, ${challenge.difficulty.toLowerCase()}`} />
      </ul>
    </>
  )
}

/** Finished lessons that were not perfect. Hidden until there is something to improve. */
function Redo({ state }: { state: UserState }) {
  const redo = lessonsToRedo(state)
  if (redo.length === 0) return null
  return (
    <>
      <Heading>Worth another go</Heading>
      <ul className={LIST}>
        {redo.map(({ ref, accuracy }) => (
          <Task key={ref.lesson.id} to={`/lesson/${ref.lesson.id}`} icon={<span className="tnum text-[17px] font-extrabold text-flame">{accuracy}%</span>} title={ref.lesson.title} body={`${ref.course.name}, ${ref.unit.title}`} action="Redo" quiet />
        ))}
      </ul>
    </>
  )
}

const TILE = 'press flex flex-col rounded-2xl border-2 border-line bg-card p-5'

function Compete({ state }: { state: UserState }) {
  const bosses = allBosses()
  const beaten = bosses.filter((b) => state.lessons[b.boss.id]).length
  const next = nextBoss(state, state.profile.language ?? DEFAULT_COURSE)
  const { played, won } = state.duels
  return (
    <>
      <Heading>Compete</Heading>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/bosses" className={TILE}>
          <span className="mb-3 flex h-[112px] items-end justify-center"><Monster id={next?.boss.id ?? bosses[0].boss.id} size={112} defeated={!next} /></span>
          <span className="text-[17px] font-bold text-ink">{next ? `Next boss: ${next.boss.title}` : 'Every boss beaten'}</span>
          <span className="mt-auto pt-3"><Bar value={beaten} max={bosses.length} className="h-3" /><span className="tnum mt-1.5 block text-[14px] text-mute">{beaten} of {bosses.length} bosses beaten</span></span>
        </Link>
        <Link to="/duels" className={TILE}>
          <span className="mb-3 flex h-[112px] items-end justify-center gap-3" aria-hidden="true">
            <Mascot expression="determined" size={84} /><span className="pb-7 text-[20px] font-black text-faint">vs</span><span className="-scale-x-100"><Mascot expression="victorious" size={84} /></span>
          </span>
          <span className="text-[17px] font-bold text-ink">Duels</span>
          <span className="mt-1 text-[14px] text-mute">Race another coder to the same answer</span>
          <span className="tnum mt-auto pt-3 text-[14px] font-bold text-body">{played === 0 ? 'No duels yet' : `${won} won out of ${played}`}</span>
        </Link>
      </div>
    </>
  )
}

/** The last seven days of XP as bars; opens the full statistics. */
function Statistics({ state, today }: { state: UserState; today: string }) {
  const week = weekOfXp(state, today)
  const top = Math.max(state.dailyGoal, ...week.map((d) => d.xp))
  const total = week.reduce((n, d) => n + d.xp, 0)
  return (
    <Link to="/stats" className={TILE} aria-label={`Statistics: ${total} XP in the last 7 days`}>
      <span className="flex items-baseline justify-between"><span className="text-[17px] font-bold text-ink">Statistics</span><span className="tnum text-[14px] font-bold text-mute">{total.toLocaleString()} XP</span></span>
      <span className="mt-4 flex flex-1 items-end gap-2" aria-hidden="true">
        {week.map(({ day, xp }) => (
          <span key={day} className="flex flex-1 flex-col items-center gap-1.5">
            <span className="flex h-[72px] w-full items-end overflow-hidden rounded-lg bg-raised"><span className={cx('w-full rounded-lg', xp >= state.dailyGoal ? 'bg-gold' : 'bg-blue')} style={{ height: `${(xp / top) * 100}%` }} /></span>
            <span className={cx('text-[12px] font-bold', day === today ? 'text-ink' : 'text-faint')}>{parseDay(day).toLocaleDateString('en', { weekday: 'narrow' })}</span>
          </span>
        ))}
      </span>
    </Link>
  )
}

function Playground() {
  return (
    <Link to="/playground" className={TILE}>
      <span className="text-[17px] font-bold text-ink">Playground</span>
      <span className="mt-1 text-[14px] text-mute">Write and run anything you like</span>
      <code className="mt-4 block flex-1 whitespace-pre rounded-xl bg-raised p-3.5 font-mono text-[13px] leading-relaxed text-body">{PLAY_SAMPLE}</code>
    </Link>
  )
}

/** The Practice tab: a round of questions, today's two tasks, lessons worth repeating, then bosses, duels, the playground and statistics. */
export function Practice() {
  const { state } = useApp()
  const today = dayKey()
  return (
    <div className="pb-4">
      <h1 className="text-2xl font-extrabold text-ink">Practice</h1>
      <QuickPractice state={state} course={state.profile.language ?? DEFAULT_COURSE} />
      <Today state={state} today={today} />
      <Redo state={state} />
      <Compete state={state} />
      <Heading>Your space</Heading>
      <div className="grid gap-4 sm:grid-cols-2">
        <Statistics state={state} today={today} />
        <Playground />
      </div>
    </div>
  )
}
