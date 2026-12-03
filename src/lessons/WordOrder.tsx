import { QuestionPrompt } from './QuestionPrompt'
import { ChoiceActionPanel } from './ExerciseActionPanel'
import type { ReactNode } from 'react'
import { exerciseLabels } from './lessonTemplates'
import { wordTokenLabel } from './wordBank'
import type { Option, WordOrderExercise } from './engine'

export function WordOrder({ exercise, bank, order, score, actionTarget, onOrder, onCheck, onContinue, onPlayAudio, reference }: {
  exercise: WordOrderExercise; reference?: ReactNode; bank: Option[]; order: string[]; score?: number; actionTarget: HTMLDivElement | null
  onOrder: (order: string[]) => void; onCheck: () => void; onContinue: () => void; onPlayAudio?: (text: string) => void
}) {
  const labels = new Map(exercise.options.map(({ id, text }) => [id, text]))
  const label = (id: string) => wordTokenLabel(labels.get(id) ?? '')
  const checked = score !== undefined
  const complete = bank.length > 0 && order.length === bank.length

  return <div className="word-order">
    <div className="fill-in-blank__heading"><h2 className="lesson-accent-heading">{exercise.instruction ?? exerciseLabels.wordOrder}</h2>{reference}</div>
    {exercise.context && <p>{exercise.context}</p>}
    <QuestionPrompt text={exercise.prompt} plain={exercise.silent} language={exercise.promptLanguage ?? exercise.book?.language ?? 'ru'} onPlayAudio={onPlayAudio} />
    <div className="word-order__answer" role="group" aria-label="Собранное предложение">
      {order.map((id) => <button className="lesson-option word-order__chip" type="button" key={id} lang="et"
        disabled={checked} onClick={() => onOrder(order.filter((part) => part !== id))}>{label(id)}</button>)}
    </div>
    <div className="word-order__bank" role="group" aria-label="Банк слов">
      {bank.map(({ id }) => order.includes(id)
        ? <span key={id} className="lesson-option word-order__chip word-order__placeholder" aria-hidden="true"><span>{label(id)}</span></span>
        : <button key={id} className="lesson-option word-order__chip" type="button" lang="et" disabled={checked || complete}
          onClick={() => onOrder([...order, id])}>{label(id)}</button>)}
    </div>
    <ChoiceActionPanel target={actionTarget} ready={complete} score={score}
      correctAnswer={exercise.order.map((id) => labels.get(id)).join(' ')} onCheck={onCheck} onContinue={onContinue} />
  </div>
}
