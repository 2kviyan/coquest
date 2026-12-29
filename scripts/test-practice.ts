/**
 * Tests what the Practice page suggests: lessons to redo, the next boss, the week's XP and quick practice.
 *   node scripts/test-practice.ts
 */
import assert from 'node:assert/strict'
import { COURSES, allBosses } from '../src/content/index.ts'
import { newUserState } from '../src/lib/gamification.ts'
import { ROUND_LENGTH, lessonsToRedo, nextBoss, quickRound, weekOfXp } from '../src/lib/practice.ts'
import type { LessonResult, UserState } from '../src/lib/types.ts'

const result = (accuracy: number): LessonResult => ({ at: '2026-12-20T10:00:00Z', accuracy, xp: 20, perfect: accuracy === 100 })
const [a, b, c, d] = COURSES[0].units.flatMap((u) => u.lessons).map((l) => l.id)
const base: UserState = newUserState('ada')

// The two weakest finished lessons come first; perfect ones, bosses and unknown ids never show.
const boss = allBosses()[0]
const state: UserState = { ...base, lessons: { [a]: result(90), [b]: result(100), [c]: result(60), [d]: result(75), [boss.boss.id]: result(50), gone: result(10) } }
assert.deepEqual(lessonsToRedo(state).map((r) => [r.ref.lesson.id, r.accuracy]), [[c, 60], [d, 75]])
assert.deepEqual(lessonsToRedo(base), [])

// The next boss comes from the learner's own course, then any course, then none.
assert.equal(nextBoss(base, boss.course.id)?.boss.id, boss.boss.id)
assert.notEqual(nextBoss(state, boss.course.id)?.boss.id, boss.boss.id)
const allBeaten = { ...base, lessons: Object.fromEntries(allBosses().map((x) => [x.boss.id, result(100)])) }
assert.equal(nextBoss(allBeaten, boss.course.id), null)

const day = { xp: 40, seconds: 60, lessons: 1, correct: 5, attempts: 5, langs: {} }
const week = weekOfXp({ ...base, days: { '2026-12-29': day, '2026-12-01': day } }, '2026-12-29')
assert.equal(week.length, 7)
assert.deepEqual([week[0], week[6]], [{ day: '2026-12-23', xp: 0 }, { day: '2026-12-29', xp: 40 }])

// Quick practice asks about finished lessons only, mistakes first, and avoids repeating the last round.
assert.deepEqual(quickRound(base, 'x'), [])
const round = quickRound(state, 'x')
assert.equal(round.length, ROUND_LENGTH)
assert.equal(new Set(round.map((q) => q.key)).size, ROUND_LENGTH)
assert.ok(round.every((q) => [a, c, d].includes(q.lessonId)), 'lessons with mistakes come before perfect ones')
assert.deepEqual(quickRound(state, 'x'), round)
const many: UserState = { ...base, lessons: Object.fromEntries(COURSES[0].units.flatMap((u) => u.lessons).map((l) => [l.id, result(80)])) }
const first = quickRound(many, 'one').map((q) => q.key)
assert.ok(quickRound(many, 'two', first).every((q) => !first.includes(q.key)))
// With too few new questions, old ones fill the round again.
const single = { ...base, lessons: { [a]: result(100) } }
const only = quickRound(single, 'one')
assert.ok(only.length > 0)
assert.equal(quickRound(single, 'two', only.map((q) => q.key)).length, only.length)

console.log('practice: all tests passed')
