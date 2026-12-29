import { useState } from 'react'
import { dayKey } from '../lib/dates'
import { withName } from '../lib/greeting'
import { PERKS, SALE, saleDaysLeft } from '../lib/plans'
import { useTutorReady } from '../lib/useTutorReady'
import type { PlanTier } from '../lib/types'
import { Mascot } from './Mascot'
import { Action, Benefits, PlanChoice } from './PlanCards'
import { Button, ScreenFooter } from './ui'

/** Who it is for, and the deal, before any prices. */
function Hero({ name, course, onSale }: { name: string; course: string; onSale: boolean }) {
  return (
    <header className="grad-hero glow-blue relative flex items-end gap-1 overflow-hidden rounded-[28px] pl-5 pr-2 pt-5 sm:pl-8 sm:pr-8">
      <div className="min-w-0 flex-1 self-center pb-5 sm:pb-6">
        <h1 className="text-[25px] font-black leading-[1.1] tracking-tight text-balance text-white sm:text-[36px]">{withName('You are all set!', name)}</h1>
        <p className="mt-2 text-[15px] font-semibold leading-snug sm:text-[16px] text-white/85">Every {course} lesson is free, forever. Pro and Max add extras on top.</p>
        {onSale && <p className="mt-3 inline-block whitespace-nowrap rounded-full bg-white text-[#1D5FD1] px-3 py-1 text-[13px] font-extrabold">{SALE.name}, ends {SALE.endsOn}</p>}
      </div>
      <span className="-mb-2 w-[92px] shrink-0 sm:w-[132px] [&_svg]:h-auto [&_svg]:w-full"><Mascot expression="victorious" motion="jump" size={132} /></span>
    </header>
  )
}

/** The last welcome screen: pick a plan and see what it adds, with both ways forward always in view. */
export function WelcomePlans({ name, course, current, onFree, onCheckout }: { name: string; course: string; current: PlanTier | null; onFree: () => void; onCheckout: () => void }) {
  const tutorReady = useTutorReady()
  const [tier, setTier] = useState<PlanTier>(current ?? 'max')
  const onSale = saleDaysLeft(dayKey()) !== null
  return (
    <>
      <div className="flex flex-1 flex-col overflow-y-auto">
        <div className="animate-rise mx-auto my-auto w-full max-w-[820px] px-4 py-5">
          <Hero name={name} course={course} onSale={onSale} />
          <div className="mt-6 grid gap-6 md:grid-cols-2 md:gap-10">
            <div>
              <PlanChoice tier={tier} onPick={setTier} onSale={onSale} />
              <p className="mt-3 text-[14px] text-mute">Per month, cancel any time. Find these later in the Plans tab.</p>
            </div>
            <section aria-live="polite">
              <h2 className="mb-3 text-[17px] font-extrabold text-ink">With {PERKS[tier].name} you get</h2>
              <Benefits key={tier} tier={tier} tutorReady={tutorReady} />
            </section>
          </div>
        </div>
      </div>
      <ScreenFooter>
        <Button size="lg" variant="ghost" className="order-2 w-full sm:order-1 sm:w-auto" onClick={onFree}>{current ? 'Continue' : 'Stay on Free'}</Button>
        <div className="order-1 w-full sm:order-2 sm:w-[320px]"><Action tier={tier} current={current} onCheckout={onCheckout} /></div>
      </ScreenFooter>
    </>
  )
}
