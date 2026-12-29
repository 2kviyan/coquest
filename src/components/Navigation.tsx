import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { dayKey } from '../lib/dates'
import { canClaimDaily } from '../lib/rewards'
import { isWinterSeason } from '../lib/season'
import { useApp } from '../state/AppContext'
import { Avatar } from './Avatar'
import { LeagueIcon, LearnIcon, PlansIcon, PracticeIcon, RewardsIcon, TutorIcon } from './icons'
import { cx } from './ui'
import { SnowDrift } from './Winter'
import { Wordmark } from './Wordmark'

interface NavItem { to: string; label: string; icon: (props: { size?: number }) => ReactNode; match: string[] }

/** The main sections, in the same order on the phone tab bar and the desktop sidebar. */
const NAV: NavItem[] = [
  { to: '/', label: 'Learn', icon: LearnIcon, match: ['/', '/learn'] },
  { to: '/leaderboard', label: 'Leaderboard', icon: LeagueIcon, match: ['/leaderboard'] },
  { to: '/practice', label: 'Practice', icon: PracticeIcon, match: ['/practice', '/puzzle', '/playground', '/daily', '/duels', '/bosses', '/stats'] },
  { to: '/rewards', label: 'Rewards', icon: RewardsIcon, match: ['/rewards', '/shop', '/quests'] },
  { to: '/tutor', label: 'Tutor', icon: TutorIcon, match: ['/tutor'] },
  { to: '/plans', label: 'Plans', icon: PlansIcon, match: ['/plans'] },
]

const PROFILE_MATCH = ['/profile']

const isActive = (match: string[], path: string): boolean =>
  match.some((m) => (m === '/' ? path === '/' : path === m || path.startsWith(`${m}/`)))

/** Where the current page sits in the bar (Profile comes after the main sections), or -1. */
const sectionIndex = (path: string): number =>
  isActive(PROFILE_MATCH, path) ? NAV.length : NAV.findIndex((item) => isActive(item.match, path))

/** Which section a page belongs to, and its place in the bar, so page changes can slide the right way. */
export const pageSection = (path: string): { key: string; order: number } => {
  const order = sectionIndex(path)
  return { key: isActive(['/', '/learn'], path) && !path.endsWith('/glossary') ? 'learn' : path, order: order < 0 ? NAV.length + 1 : order }
}

/** Sidebar rows are 56px high with 8px between them. */
const ROW_STEP_PX = 64
const slidePill = 'pointer-events-none absolute rounded-2xl border-2 border-blue-line bg-blue-soft transition-[transform,opacity] duration-400 ease-[cubic-bezier(0.3,1.35,0.5,1)]'

const navClass = (active: boolean) =>
  cx(
    'label press relative flex h-[56px] shrink-0 items-center justify-center gap-5 rounded-2xl border-2 border-transparent text-[16px] lg:justify-start lg:px-3 transition-colors',
    active ? 'text-blue' : 'text-mute hover:bg-surface',
  )

const tabClass = (active: boolean) =>
  cx('press relative flex h-12 w-full max-w-14 items-center justify-center rounded-xl border-2 transition-colors', active ? 'border-transparent' : 'border-transparent hover:bg-surface')

/** A small dot that marks a section with something waiting, such as an unclaimed chest. */
function Dot({ className }: { className?: string }) {
  return <span className={cx('absolute h-3 w-3 rounded-full border-2 border-card bg-bad', className)} aria-hidden="true" />
}

/** True when today's chest is unclaimed or a bonus chest is waiting to be opened. */
function useRewardWaiting(): boolean {
  const { state } = useApp()
  return canClaimDaily(state, dayKey()) || state.chests.length > 0
}

/** Tablets: a slim column of icons. Desktop: the full navigation with labels. */
export function Sidebar() {
  const { state } = useApp()
  const { pathname } = useLocation()
  const waiting = useRewardWaiting()
  const profileOn = isActive(PROFILE_MATCH, pathname)
  const at = sectionIndex(pathname)
  return (
    <aside className="sticky top-0 z-40 hidden h-dvh w-[88px] shrink-0 flex-col border-r-2 border-line px-3 md:flex lg:w-72 lg:px-4 2xl:w-80 2xl:px-5">
      <Link to="/" className="flex justify-center pb-6 pt-7 lg:block lg:px-4 lg:pt-8" aria-label="CoQuest home">
        <img src="/favicon.svg" alt="" className="h-12 w-12 lg:hidden" /><span className="hidden lg:block"><Wordmark /></span>
      </Link>
      <nav className="relative flex flex-1 flex-col gap-2" aria-label="Main">
        <span className={cx(slidePill, 'glow-blue inset-x-0 top-0 h-[56px]', at < 0 && 'opacity-0')} style={{ transform: `translateY(${Math.max(0, at) * ROW_STEP_PX}px)` }} aria-hidden="true" />
        {NAV.map(({ to, label, icon: Icon, match }) => {
          const on = isActive(match, pathname)
          return (
            <Link key={to} to={to} aria-label={label} title={label} aria-current={on ? 'page' : undefined} className={navClass(on)}>
              <span className="relative">
                <Icon size={32} />
                {to === '/rewards' && waiting && <Dot className="-right-1 -top-1" />}
              </span>
              <span className="hidden lg:inline">{label}</span>
            </Link>
          )
        })}
        <Link to="/profile" aria-label="Profile" title="Profile" aria-current={profileOn ? 'page' : undefined} className={navClass(profileOn)}>
          <Avatar avatar={state.avatar} size={32} /><span className="hidden lg:inline">Profile</span>
        </Link>
      </nav>
    </aside>
  )
}

/**
 * Phones: a plain bar fixed along the bottom edge, six equal cells with the icon
 * alone. The current section's icon sits in an outlined, tinted box. Profile is at the top left.
 */
export function TabBar() {
  const { pathname } = useLocation()
  const waiting = useRewardWaiting()
  // Profile has no cell here, so the highlight fades out on it.
  const at = NAV.findIndex((item) => isActive(item.match, pathname))
  return (
    <nav className="bottom-tabs fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-card pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Main">
      {isWinterSeason() && <SnowDrift />}
      <ul className="relative mx-auto flex h-16 max-w-xl items-center justify-around px-1.5">
        <li className={cx('pointer-events-none absolute inset-y-2 left-1.5 w-[calc((100%-12px)/6)] transition-[transform,opacity] duration-400 ease-[cubic-bezier(0.3,1.35,0.5,1)]', at < 0 && 'opacity-0')} style={{ transform: `translateX(${Math.max(0, at) * 100}%)` }} aria-hidden="true">
          <span className="mx-auto block h-12 w-full max-w-14 rounded-xl border-2 border-blue-line bg-blue-soft" />
        </li>
        {NAV.map(({ to, label, icon: Icon, match }) => {
          const on = isActive(match, pathname)
          return (
            <li key={to} className="flex min-w-0 flex-1 justify-center">
              <Link to={to} aria-label={label} title={label} aria-current={on ? 'page' : undefined} className={tabClass(on)}>
                <span key={String(on)} className={on ? 'tab-hop' : undefined}><Icon size={30} /></span>
                {to === '/rewards' && waiting && <Dot className="right-1 top-1" />}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
