/** What the Practice page suggests next. Pure functions, so scripts/test-practice.ts can run them in Node. */
import { allBosses, findLesson } from '../content/index.ts'
import type { BossRef, LessonRef } from '../content/index.ts'
import { lastNDays } from './dates.ts'
import { seeded } from './rewards.ts'
import type { ChoiceQuestion, LangId, UserState } from './types.ts'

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

/** Questions in one round of quick practice. */
export const ROUND_LENGTH = 5
export interface QuickQuestion { key: string; lessonId: string; question: ChoiceQuestion }

const shuffled = <T>(items: T[], seed: string): T[] => {
  const rand = seeded(seed)
  return items.map((item) => ({ item, rank: rand() })).sort((a, b) => a.rank - b.rank).map((x) => x.item)
}

/** A round from finished lessons: those with mistakes come first, and questions in `skip` come last. */
export const quickRound = (s: UserState, seed: string, skip: string[] = []): QuickQuestion[] => {
  const pool = Object.entries(s.lessons).flatMap(([lessonId, result]) =>
    (findLesson(lessonId)?.lesson.questions ?? []).flatMap((question, i) =>
      question.type === 'choice' ? [{ key: `${lessonId}:${i}`, lessonId, question, weak: result.accuracy < PERFECT }] : []))
  const order = shuffled(pool, seed)
  const seen = new Set(skip)
  const fresh = order.filter((q) => !seen.has(q.key))
  const ranked = [...fresh.filter((q) => q.weak), ...fresh.filter((q) => !q.weak), ...order.filter((q) => seen.has(q.key))]
  return shuffled(ranked.slice(0, ROUND_LENGTH), `${seed}:order`).map(({ key, lessonId, question }) => ({ key, lessonId, question }))
}
