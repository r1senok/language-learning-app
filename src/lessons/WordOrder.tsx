import { QuestionPrompt } from './QuestionPrompt'
import { ChoiceActionPanel } from './ExerciseActionPanel'
import type { ReactNode } from 'react'
import { exerciseLabels } from './lessonTemplates'
import { wordOrderTileLimit, wordTokenLabel } from './wordBank'
import { wordOrderReady } from './engine'
import type { Option, WordOrderExercise } from './engine'

export function WordOrder({ exercise, bank, order, score, actionTarget, onOrder, onCheck, onContinue, onPlayAudio, reference }: {
  exercise: WordOrderExercise; reference?: ReactNode; bank: Option[]; order: string[]; score?: number; actionTarget: HTMLDivElement | null
  onOrder: (order: string[]) => void; onCheck: () => void; onContinue: () => void; onPlayAudio?: (text: string) => void
}) {
  const labels = new Map(exercise.options.map(({ id, text }) => [id, text]))
  const tileLabels = new Map(bank.map(({ id, text }) => [id, wordTokenLabel(text)]))
  const checked = score !== undefined
  const ready = wordOrderReady(exercise, order.length, bank)
  const atLimit = order.length >= wordOrderTileLimit(exercise, bank)

  return <div className="word-order">
    <div className="fill-in-blank__heading"><h2 className="lesson-accent-heading">{exercise.instruction ?? exerciseLabels.wordOrder}</h2>{reference}</div>
    {exercise.context && <p>{exercise.context}</p>}
    <QuestionPrompt text={exercise.prompt} plain={exercise.silent} language={exercise.promptLanguage ?? exercise.book?.language ?? 'ru'} onPlayAudio={onPlayAudio} />
    <div className="word-order__answer" role="group" aria-label="Собранное предложение">
      {order.map((id) => <button className="lesson-option word-order__chip" type="button" key={id} lang="et"
        disabled={checked} onClick={() => onOrder(order.filter((part) => part !== id))}>{tileLabels.get(id)}</button>)}
    </div>
    <div className="word-order__bank" role="group" aria-label="Банк слов">
      {bank.map(({ id }) => order.includes(id)
        ? <span key={id} className="lesson-option word-order__chip word-order__placeholder" aria-hidden="true"><span>{tileLabels.get(id)}</span></span>
        : <button key={id} className="lesson-option word-order__chip" type="button" lang="et" disabled={checked || atLimit}
          onClick={() => onOrder([...order, id])}>{tileLabels.get(id)}</button>)}
    </div>
    <ChoiceActionPanel target={actionTarget} ready={ready} score={score}
      correctAnswer={exercise.order.map((id) => labels.get(id)).join(' ')} onCheck={onCheck} onContinue={onContinue} />
  </div>
}
