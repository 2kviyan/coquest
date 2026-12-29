import { X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { dayKey } from '../lib/dates'
import { PERKS, SALE, activeTier, announcementFor, dollars } from '../lib/plans'
import { useApp } from '../state/AppContext'
import { Mascot } from './Mascot'
import { PlanCards } from './PlanCards'

/** Full-screen flows where a pop-up would get in the way. */
const FOCUSED = /^\/(lesson|boss)\//

/**
 * Shown once per sale to everyone who is logged in. Outside a sale, shown once to players who joined
 * before Pro and Max existed. Closing it, or picking any option, marks it as seen.
 */
export function PlansPopup() {
  const { state, patch } = useApp()
  const { pathname } = useLocation()
  const news = announcementFor(state, dayKey())
  if (!news || FOCUSED.test(pathname)) return null
  const sale = news === 'sale'

  const close = () => patch({ plansSeen: true, saleSeen: SALE.lastDay })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="plans-popup-title">
      <button aria-label="Close" className="absolute inset-0 cursor-default bg-black/60" onClick={close} />
      <div className="animate-pop relative max-h-full w-full max-w-[560px] overflow-y-auto rounded-2xl bg-card p-4 sm:p-6">
        <button onClick={close} aria-label="Close" className="absolute right-3 top-3 rounded-lg p-1.5 text-faint hover:text-mute"><X size={22} /></button>
        <div className="mb-5 flex items-center gap-3 pr-8">
          <Mascot expression="happy" size={64} />
          <div>
            <h2 id="plans-popup-title" className="text-xl font-extrabold text-ink">{sale ? `${SALE.name}!` : 'New: CoQuest Pro and Max'}</h2>
            <p className="text-[15px] text-mute">{sale ? `Pro is ${dollars(PERKS.pro.cents)} and Max is ${dollars(PERKS.max.cents)} a month until ${SALE.endsOn}.` : 'Learning stays free forever. Want extra perks too?'}</p>
          </div>
        </div>
        <PlanCards current={activeTier(state)} onFree={close} onCheckout={close} />
        <p className="mt-3 text-center text-[13px] text-faint">You can see these plans any time in the Plans tab.</p>
      </div>
    </div>
  )
}
