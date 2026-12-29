import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { dayKey } from './dates'
import { liveStreak } from './gamification'
import { lastStreakCelebration, shouldCelebrateStreak } from './streakShare'
import type { UserState } from './types'

const HOME_PATHS = ['/', '/learn']

/**
 * Opens the streak page when the learner comes home after the day's first activity, from day 2 on.
 * A lesson shows the streak itself; this covers practice, puzzles and everything else, once a day.
 */
export function useStreakPage(state: UserState, active: boolean): void {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => {
    if (!active || !HOME_PATHS.includes(pathname)) return
    const today = dayKey()
    if (state.lastActive !== today || !shouldCelebrateStreak(liveStreak(state), lastStreakCelebration(), today)) return
    navigate('/streak')
  }, [active, pathname, state, navigate])
}
