import { Check, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { courseById, findLesson, nextStep, stepPath, stepTitle } from '../content'
import { haptic } from '../lib/haptics'
import { quickRound } from '../lib/practice'
import type { QuickQuestion } from '../lib/practice'
import type { LangId, UserState } from '../lib/types'
import { Mascot } from './Mascot'
import { Button, Code, LinkButton, Prose, cx } from './ui'

const CARD = 'mt-5 rounded-2xl border-2 border-line bg-card p-5 sm:p-6'
const newSeed = () => String(Math.random())

/** One dot per question: green for right, red for wrong, outlined for the one on screen. */
function Dots({ marks, total }: { marks: boolean[]; total: number }) {
  return (
    <span className="flex items-center gap-1.5" role="img" aria-label={`Question ${Math.min(marks.length + 1, total)} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cx('h-3 rounded-full transition-all duration-300', i === marks.length ? 'w-7 bg-blue' : 'w-3', i < marks.length ? (marks[i] ? 'bg-ok' : 'bg-bad') : i > marks.length && 'bg-line')} />
      ))}
    </span>
  )
}

function Options({ item, picked, onPick }: { item: QuickQuestion; picked: number | null; onPick: (i: number) => void }) {
  const { options, answer, code } = item.question
  return (
    <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
      {options.map((option, i) => {
        const right = picked !== null && i === answer, wrong = picked === i && i !== answer
        return (
          <button key={option} disabled={picked !== null} onClick={() => onPick(i)}
            className={cx('flex min-h-[56px] items-center justify-between gap-3 rounded-xl border-2 border-b-4 px-4 py-3 text-left text-[15px] font-semibold transition-colors enabled:hover:bg-surface enabled:active:translate-y-0.5 enabled:active:border-b-2',
              right ? 'border-ok bg-green-soft text-ok' : wrong ? 'answer-wrong border-bad bg-bad-soft text-bad-dark' : picked !== null ? 'border-line text-faint' : 'border-line text-body')}>
            <span className={cx('whitespace-pre-wrap', code && 'font-mono')}>{option}</span>
            {right && <Check size={20} strokeWidth={3.5} className="shrink-0" />}{wrong && <X size={20} strokeWidth={3.5} className="shrink-0" />}
          </button>
        )
      })}
    </div>
  )
}

function Finished({ round, marks, onAgain }: { round: QuickQuestion[]; marks: boolean[]; onAgain: () => void }) {
  const right = marks.filter(Boolean).length
  const missed = [...new Set(round.filter((_, i) => !marks[i]).map((q) => q.lessonId))]
  return (
    <div className="animate-rise flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left" role="status">
      <Mascot expression={missed.length === 0 ? 'victorious' : 'thinking'} size={120} enter />
      <div className="min-w-0 flex-1">
        <p className="text-2xl font-extrabold text-ink">{missed.length === 0 ? 'All correct!' : `${right} of ${round.length} right`}</p>
        {missed.length > 0 && (
          <p className="mt-1 text-[15px] text-mute">Look again at {missed.map((id, i) => (
            <span key={id}>{i > 0 && (i === missed.length - 1 ? ' and ' : ', ')}<Link to={`/lesson/${id}`} className="font-bold text-ink underline decoration-2 underline-offset-4">{findLesson(id)?.lesson.title}</Link></span>
          ))}.</p>
        )}
        <Button size="lg" className="mt-4 w-full sm:w-auto" onClick={onAgain}>Another round</Button>
      </div>
    </div>
  )
}

/** Before the first lesson there is nothing to practise yet, so this leads there. */
function StartFirst({ course }: { course: LangId }) {
  const step = nextStep(courseById(course)!, {})
  if (!step) return null
  return (
    <section className={cx(CARD, 'flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left')}>
      <Mascot expression="excited" size={120} />
      <div className="flex-1">
        <h2 className="text-xl font-extrabold text-ink">Practice starts after your first lesson</h2>
        <p className="mb-4 mt-1 text-[15px] text-mute">Questions from what you have learned will wait for you here.</p>
        <LinkButton to={stepPath(step)} size="lg" className="w-full sm:w-auto">Start {stepTitle(step)}</LinkButton>
      </div>
    </section>
  )
}

/** A round of questions from finished lessons, answered right on the Practice page. */
export function QuickPractice({ state, course }: { state: UserState; course: LangId }) {
  const [round, setRound] = useState(() => quickRound(state, newSeed()))
  const [marks, setMarks] = useState<boolean[]>([])
  const [picked, setPicked] = useState<number | null>(null)
  const prompt = useRef<HTMLHeadingElement>(null)
  // The answered question leaves the page, so move keyboard focus to the new one.
  useEffect(() => { if (marks.length > 0) prompt.current?.focus({ preventScroll: true }) }, [marks.length])
  if (round.length === 0) return <StartFirst course={course} />

  const again = () => { setRound(quickRound(state, newSeed(), round.map((q) => q.key))); setMarks([]); setPicked(null) }
  if (marks.length === round.length) return <section className={CARD}><Finished round={round} marks={marks} onAgain={again} /></section>

  const item = round[marks.length]
  const { question } = item
  const right = picked === question.answer
  const pick = (i: number) => { setPicked(i); haptic(i === question.answer ? 'good' : 'bad') }
  const next = () => { setMarks([...marks, right]); setPicked(null) }
  return (
    <section className={CARD} aria-label="Quick practice">
      <div className="flex items-center justify-between gap-4">
        <span className="truncate text-[14px] font-bold text-mute">{findLesson(item.lessonId)?.lesson.title}</span>
        <Dots marks={marks} total={round.length} />
      </div>
      <div key={item.key} className="animate-rise">
        <h2 ref={prompt} tabIndex={-1} className="mt-4 text-xl font-extrabold leading-snug text-ink outline-none sm:text-[22px]">{question.prompt}</h2>
        {question.code && <Code code={question.code} className="mt-4" />}
        <Options item={item} picked={picked} onPick={pick} />
      </div>
      {picked !== null && (
        <div className="animate-rise mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between" role="status">
          <div className="min-w-0">
            <p className={cx('text-lg font-extrabold', right ? 'text-ok' : 'text-bad-dark')}>{right ? 'Correct' : 'Not quite'}</p>
            <Prose text={question.explain} className="!text-[15px]" />
          </div>
          <Button size="lg" className="w-full sm:w-auto" onClick={next} autoFocus>{marks.length + 1 === round.length ? 'See result' : 'Next'}</Button>
        </div>
      )}
    </section>
  )
}
