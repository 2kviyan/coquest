/**
 * CoQuest's paid plans, Pro and Max, sold as monthly subscriptions on Polar (polar.sh).
 * A subscription belongs to the learner's CoQuest account: checkout is created for that account and
 * the server reads the plan back from Polar (api/plan.ts, src/lib/planApi.ts), so no licence key is
 * ever needed. The perks below then switch on. Lessons stay free on every plan.
 * Pure functions only, so scripts/test-plans.ts can run them in Node.
 */
import { daysBetween, weekStartOf } from './dates.ts'
import { addGems } from './gamification.ts'
import { MAX_SAVERS } from './rewards.ts'
import type { PlanState, PlanTier, UserState } from './types.ts'

export interface Perks {
  name: string
  /** Monthly price in US cents. Must match what Polar charges. */
  cents: number
  /** The price outside the sale, shown crossed out while it runs. */
  usualCents: number
  welcomeGems: number
  freezesPerWeek: number
  bossRetriesPerWeek: number
  detailedStats: boolean
  earlyAccess: boolean
}

export const PERKS: Readonly<Record<PlanTier, Perks>> = {
  pro: { name: 'Pro', cents: 299, usualCents: 699, welcomeGems: 10_000, freezesPerWeek: 1, bossRetriesPerWeek: 3, detailedStats: false, earlyAccess: false },
  max: { name: 'Max', cents: 399, usualCents: 999, welcomeGems: 50_000, freezesPerWeek: 3, bossRetriesPerWeek: 5, detailedStats: true, earlyAccess: true },
}

/** The sale the plan cards announce. It disappears by itself after `lastDay`; Polar's prices are changed by hand. */
export const SALE = { name: 'New Year Sale', endsOn: 'January 7', lastDay: '2027-01-07' } as const

const DAYS_PER_MONTH = 30
export const dollars = (cents: number): string => (cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`)
export const perDay = (tier: PlanTier): string => dollars(Math.round(PERKS[tier].cents / DAYS_PER_MONTH))

/** Days until the sale's last day (0 on the day itself), or null once it is over. */
export const saleDaysLeft = (today: string): number | null => {
  const left = daysBetween(today, SALE.lastDay)
  return left >= 0 ? left : null
}

/** What each plan's card lists (each line fits Polar's 42-character benefit limit). */
export const PLAN_FEATURES: Readonly<Record<PlanTier, readonly { text: string }[]>> = {
  pro: [
    { text: '10,000 gems the moment you subscribe' },
    { text: '1 free streak freeze every week' },
    { text: 'Special Pro badge on profile and board' },
    { text: 'Unlimited practice, anytime' },
    { text: '3 boss retries every week' },
  ],
  max: [
    { text: '50,000 gems the moment you subscribe' },
    { text: '3 free streak freezes every week' },
    { text: '5 boss retries every week' },
    { text: 'Unlimited practice, anytime' },
    { text: 'Detailed stats on your progress' },
    { text: 'Early access to new courses and features' },
    { text: 'Tutor: ask it anything, anytime' },
  ],
}

/** Polar settings. Product IDs live on the server (api/_plans.ts). */
export const POLAR = {
  /** Turn off to show "Coming soon" instead of the checkout buttons. */
  live: true,
  /** Polar's customer portal, where subscribers manage or cancel. */
  portal: 'https://polar.sh/coquest/portal',
}

const HOUR_MS = 60 * 60 * 1000
/** Check the account's plan again at most once a day. */
export const RECHECK_MS = 24 * HOUR_MS
/** Keep perks for a week without a successful check (offline, or Polar unreachable). */
export const GRACE_MS = 7 * 24 * HOUR_MS

const TIERS: readonly PlanTier[] = ['pro', 'max']
export const isTier = (value: unknown): value is PlanTier => TIERS.includes(value as PlanTier)

/** The plan whose perks apply now, or null on the free plan (or when the last good check is too old). */
export const activeTier = (s: UserState, now: Date = new Date()): PlanTier | null => {
  if (!s.plan) return null
  const age = now.getTime() - Date.parse(s.plan.checkedAt)
  return Number.isFinite(age) && age <= GRACE_MS ? s.plan.tier : null
}

/** Which pop-up to show once: a running sale goes to everyone, the plans only to those without one. */
export const announcementFor = (s: UserState, today: string, now: Date = new Date()): 'sale' | 'plans' | null => {
  if (saleDaysLeft(today) !== null) return s.saleSeen === SALE.lastDay ? null : 'sale'
  return s.plansSeen || activeTier(s, now) ? null : 'plans'
}

export const perksOf = (s: UserState, now: Date = new Date()): Perks | null => {
  const tier = activeTier(s, now)
  return tier ? PERKS[tier] : null
}

export const needsRecheck = (s: UserState, now: Date = new Date()): boolean =>
  s.plan !== null && now.getTime() - Date.parse(s.plan.checkedAt) >= RECHECK_MS

/** Gives this week's free streak freezes, once per week, never above the usual cap. */
export const applyWeeklyPerks = (s: UserState, today: string, now: Date = new Date()): UserState => {
  const perks = perksOf(s, now)
  const week = weekStartOf(today)
  if (!perks || !s.plan || s.plan.perksWeek === week) return s
  const freezes = Math.max(s.freezes, Math.min(MAX_SAVERS, s.freezes + perks.freezesPerWeek))
  return { ...s, freezes, plan: { ...s.plan, perksWeek: week, retriesUsed: 0 } }
}

/** Switches a plan on (or confirms it). Welcome gems come once per plan per account. */
export const activatePlan = (s: UserState, tier: PlanTier, today: string, now: Date = new Date()): UserState => {
  const at = now.toISOString()
  const plan: PlanState = {
    tier,
    activatedAt: s.plan?.activatedAt ?? at,
    checkedAt: at,
    perksWeek: s.plan?.tier === tier ? s.plan.perksWeek : '',
    retriesUsed: s.plan?.tier === tier ? s.plan.retriesUsed : 0,
  }
  const firstTime = !s.planGems.includes(tier)
  const withGems = firstTime ? addGems(s, PERKS[tier].welcomeGems, `CoQuest ${PERKS[tier].name} welcome gems`) : s
  return applyWeeklyPerks({ ...withGems, plan, planGems: firstTime ? [...s.planGems, tier] : s.planGems }, today, now)
}

/** Applies what the server says the account pays for: a plan switches perks on, null ends them. */
export const applyAccountPlan = (s: UserState, tier: PlanTier | null, today: string, now: Date = new Date()): UserState =>
  tier ? activatePlan(s, tier, today, now) : s.plan ? endPlan(s) : s

/** Ends the plan (cancelled or refunded). Gems already given stay. */
export const endPlan = (s: UserState): UserState => ({ ...s, plan: null })

export const bossRetriesLeft = (s: UserState, today: string, now: Date = new Date()): number => {
  const perks = perksOf(s, now)
  if (!perks || !s.plan) return 0
  const used = s.plan.perksWeek === weekStartOf(today) ? s.plan.retriesUsed : 0
  return Math.max(0, perks.bossRetriesPerWeek - used)
}

/** Uses one of this week's boss retries. Unchanged when none are left. */
export const spendBossRetry = (s: UserState, today: string, now: Date = new Date()): UserState => {
  if (bossRetriesLeft(s, today, now) <= 0 || !s.plan) return s
  const week = weekStartOf(today)
  const used = s.plan.perksWeek === week ? s.plan.retriesUsed : 0
  return { ...s, plan: { ...s.plan, perksWeek: week, retriesUsed: used + 1 } }
}

// ── Reading saved state ───────────────────────────────────────────────────
const text = (value: unknown): string => (typeof value === 'string' ? value : '')

export const readPlan = (raw: unknown): PlanState | null => {
  if (!raw || typeof raw !== 'object') return null
  const p = raw as Partial<PlanState>
  if (!isTier(p.tier) || Number.isNaN(Date.parse(text(p.checkedAt)))) return null
  return {
    tier: p.tier,
    activatedAt: text(p.activatedAt) || text(p.checkedAt),
    checkedAt: text(p.checkedAt),
    perksWeek: text(p.perksWeek),
    retriesUsed: typeof p.retriesUsed === 'number' && p.retriesUsed >= 0 ? Math.floor(p.retriesUsed) : 0,
  }
}

export const readPlanGems = (raw: unknown): PlanTier[] => (Array.isArray(raw) ? [...new Set(raw.filter(isTier))] : [])
