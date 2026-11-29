import { QuestionPrompt } from './QuestionPrompt'
import { ChoiceActionPanel } from './ExerciseActionPanel'
import type { ReactNode } from 'react'
import { exerciseLabels } from './lessonTemplates'
import { shuffledWordBank, wordTokenLabel } from './wordBank'
import { wordOrderReady } from './engine'
import type { WordOrderExercise } from './engine'

export function WordOrder({ exercise, attemptSeed, order, score, actionTarget, onOrder, onCheck, onContinue, onPlayAudio, reference }: {
  exercise: WordOrderExercise; reference?: ReactNode; attemptSeed: string; order: string[]; score?: number; actionTarget: HTMLDivElement | null
  onOrder: (order: string[]) => void; onCheck: () => void; onContinue: () => void; onPlayAudio?: (text: string) => void
}) {
  const bank = shuffledWordBank(exercise.id, exercise.options, exercise.order, attemptSeed)
  const labels = new Map(exercise.options.map(({ id, text }) => [id, text]))
  const terminal = new Set([exercise.order, ...exercise.alternativeOrders ?? []].map((sequence) => sequence[sequence.length - 1]))
  const label = (id: string) => wordTokenLabel(labels.get(id) ?? '', terminal.has(id))
  const checked = score !== undefined
  const complete = wordOrderReady(exercise, order.length)

  return <div className="word-order">
    <div className="fill-in-blank__heading"><h2 className="lesson-accent-heading">{exerciseLabels.wordOrder}</h2>{reference}</div>
    {exercise.context && <p>{exercise.context}</p>}
    <QuestionPrompt text={exercise.prompt} plain={exercise.silent} language={exercise.book?.language ?? 'ru'} onPlayAudio={onPlayAudio} />
    <div className="word-order__answer" role="group" aria-label="Собранное предложение">
      {order.map((id) => <button className="lesson-option word-order__chip" type="button" key={id} lang="et"
        disabled={checked} onClick={() => onOrder(order.filter((part) => part !== id))}>{label(id)}</button>)}
    </div>
    <div className="word-order__bank" role="group" aria-label="Банк слов">
      {bank.map(({ id }) => order.includes(id)
        ? <span key={id} className="lesson-option word-order__chip word-order__placeholder" aria-hidden="true"><span>{label(id)}</span></span>
        : <button key={id} className="lesson-option word-order__chip" type="button" lang="et" disabled={checked || order.length >= Math.max(exercise.order.length, ...exercise.alternativeOrders?.map((sequence) => sequence.length) ?? [])}
          onClick={() => onOrder([...order, id])}>{label(id)}</button>)}
    </div>
    <ChoiceActionPanel target={actionTarget} ready={complete} score={score}
      correctAnswer={[exercise.order, ...exercise.alternativeOrders ?? []].map((sequence) => sequence.map((id) => labels.get(id)).join(' ')).join(' / ')} onCheck={onCheck} onContinue={onContinue} />
  </div>
}
