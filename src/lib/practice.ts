/** What the Practice page suggests next. Pure functions, so scripts/test-practice.ts can run them in Node. */
import { allBosses, findLesson } from '../content/index.ts'
import type { BossRef, LessonRef } from '../content/index.ts'
import { lastNDays } from './dates.ts'
import type { LangId, UserState } from './types.ts'

const REDO_LIMIT = 2
const PERFECT = 100
const WEEK = 7

export interface Redo { ref: LessonRef; accuracy: number }

/** Finished lessons with the most to gain from another go, weakest first. */
export const lessonsToRedo = (s: UserState): Redo[] =>
  Object.entries(s.lessons)
    .flatMap(([id, result]) => {
      const ref = findLesson(id)
      return ref && result.accuracy < PERFECT ? [{ ref, accuracy: Math.round(result.accuracy) }] : []
    })
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, REDO_LIMIT)

/** The next undefeated boss, from the learner's own course when it still has one. */
export const nextBoss = (s: UserState, courseId: LangId): BossRef | null => {
  const left = allBosses().filter((b) => !s.lessons[b.boss.id])
  return left.find((b) => b.course.id === courseId) ?? left[0] ?? null
}

/** XP for each of the last seven days, oldest first. */
export const weekOfXp = (s: UserState, today: string): { day: string; xp: number }[] =>
  lastNDays(WEEK, today).map((day) => ({ day, xp: s.days[day]?.xp ?? 0 }))
