import { Check } from 'lucide-react'
import { useState } from 'react'
import { dayKey } from '../lib/dates'
import { PERKS, POLAR, SALE, dollars, saleDaysLeft } from '../lib/plans'
import { useStartCheckout } from '../lib/useAccountPlan'
import { useTutorReady } from '../lib/useTutorReady'
import type { PlanTier } from '../lib/types'
import { OptionButton } from './OptionButton'
import { Button, cx } from './ui'

const benefitsOf = (tier: PlanTier, tutorReady: boolean): string[] => {
  const p = PERKS[tier]
  const shared = [
    `${p.welcomeGems.toLocaleString()} gems when you join`,
    `${p.freezesPerWeek} free streak ${p.freezesPerWeek === 1 ? 'freeze' : 'freezes'} a week`,
    `${p.bossRetriesPerWeek} boss retries a week`,
    `A ${p.name} badge next to your name`,
  ]
  return tier === 'pro' ? shared : [...shared, tutorReady ? 'A tutor you can ask anything' : 'A tutor you can ask anything (coming soon)', 'Detailed stats', 'New courses before everyone else']
}

const PORTAL_LINK = 'label flex h-[50px] w-full items-center justify-center rounded-2xl border-b-4 border-blue-dark bg-blue px-6 text-[15px] text-white active:translate-y-1 active:border-b-0'

/** The one big button for the chosen plan. Checkout is created for the signed-in account. */
export function Action({ tier, current, onCheckout }: { tier: PlanTier; current: PlanTier | null; onCheckout?: () => void }) {
  const checkout = useStartCheckout()
  if (current === tier) return <Button size="lg" variant="secondary" disabled className="w-full">Your plan</Button>
  if (current === 'max') return <Button size="lg" variant="secondary" disabled className="w-full">Included in Max</Button>
  if (!POLAR.live) return <Button size="lg" variant="secondary" disabled className="w-full">Not on sale right now</Button>
  // Polar allows one subscription per buyer: a subscriber changes plan in the portal, not a new checkout.
  if (current) return <a href={POLAR.portal} target="_blank" rel="noopener noreferrer" className={PORTAL_LINK}>Upgrade to Max</a>
  return (
    <Button size="lg" variant="blue" className="w-full" disabled={checkout.busy !== null} onClick={() => void checkout.start(tier, onCheckout)}>
      {checkout.busy ? 'Opening…' : `Get ${PERKS[tier].name} for ${dollars(PERKS[tier].cents)}`}
    </Button>
  )
}

/** Max or Pro, picked the way you pick an answer in a lesson. */
export function PlanChoice({ tier, onPick, onSale }: { tier: PlanTier; onPick: (tier: PlanTier) => void; onSale: boolean }) {
  return (
    <div role="radiogroup" aria-label="Choose a plan" className="space-y-3">
      {(['max', 'pro'] as const).map((id) => (
        <OptionButton key={id} selected={tier === id} onClick={() => onPick(id)} title={PERKS[id].name}
          hint={id === 'max' ? `${dollars(PERKS.max.cents - PERKS.pro.cents)} more than Pro` : 'The basics'}
          right={<span className="tnum flex items-baseline gap-2 normal-case">
            {onSale && <s className="text-[15px] font-semibold text-faint">{dollars(PERKS[id].usualCents)}</s>}
            <span className={cx('text-[22px] font-extrabold', tier === id ? 'text-blue' : 'text-ink')}>{dollars(PERKS[id].cents)}</span>
          </span>} />
      ))}
    </div>
  )
}

export function Benefits({ tier, tutorReady }: { tier: PlanTier; tutorReady: boolean }) {
  return (
    <ul className="space-y-3">
      {benefitsOf(tier, tutorReady).map((text) => (
        <li key={text} className="flex items-start gap-3 text-[16px] font-semibold text-body"><Check size={21} strokeWidth={3.5} className="mt-0.5 shrink-0 text-ok" />{text}</li>
      ))}
    </ul>
  )
}

/** Pick Max or Pro the way you pick an answer in a lesson, see what it adds, then buy it. */
export function PlanCards({ current = null, onFree, onCheckout }: { current?: PlanTier | null; onFree?: () => void; onCheckout?: () => void }) {
  const tutorReady = useTutorReady()
  const [tier, setTier] = useState<PlanTier>(current ?? 'max')
  const onSale = saleDaysLeft(dayKey()) !== null
  return (
    <div className="mx-auto w-full max-w-[520px] text-left">
      <PlanChoice tier={tier} onPick={setTier} onSale={onSale} />
      <div className="my-6 px-1"><Benefits tier={tier} tutorReady={tutorReady} /></div>
      <Action tier={tier} current={current} onCheckout={onCheckout} />
      {onFree && <Button size="lg" variant="ghost" className="mt-2 w-full" onClick={onFree}>{current ? 'Continue' : 'Stay on Free'}</Button>}
      <p className="mt-3 text-center text-[14px] text-mute">Per month, cancel any time.{onSale && ` New Year prices end ${SALE.endsOn}.`}</p>
    </div>
  )
}
