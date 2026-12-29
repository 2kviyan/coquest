import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { StreakCelebration } from '../components/StreakCelebration'
import { dayKey } from '../lib/dates'
import { liveStreak } from '../lib/gamification'
import { markStreakCelebrated } from '../lib/streakShare'
import { useApp } from '../state/AppContext'

/** The learner's streak, full screen: opens by itself once a day from day 2, or by tapping the flame counter. */
export function Streak() {
  const { state } = useApp()
  const navigate = useNavigate()
  const doneToday = state.lastActive === dayKey()

  useEffect(() => {
    if (doneToday) markStreakCelebrated()
  }, [doneToday])

  return (
    <div className="h-full">
      <StreakCelebration streak={liveStreak(state)} best={state.longestStreak} username={state.username} doneToday={doneToday} onContinue={() => navigate('/learn', { replace: true })} />
    </div>
  )
}
