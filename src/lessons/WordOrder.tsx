import { useLayoutEffect, useRef } from 'react'
import { QuestionPrompt } from './QuestionPrompt'
import { ChoiceActionPanel } from './ExerciseActionPanel'
import type { ReactNode } from 'react'
import { exerciseLabels, promptLabel } from './lessonTemplates'
import { wordOrderTileLimit, wordTokenLabel } from './wordBank'
import { wordOrderReady } from './engine'
import type { Option, WordOrderExercise } from './engine'

export function WordOrder({ exercise, bank, order, score, actionTarget, onOrder, onCheck, onContinue, onPlayAudio, reference }: {
  exercise: WordOrderExercise; reference?: ReactNode; bank: Option[]; order: string[]; score?: number; actionTarget: HTMLDivElement | null
  onOrder: (order: string[]) => void; onCheck: () => void; onContinue: () => void; onPlayAudio?: (text: string) => void
}) {
  const tiles = useRef<HTMLDivElement>(null)
  const movement = useRef<{ id: string; from: DOMRect } | null>(null)

  function move(button: HTMLButtonElement, id: string, next: string[]) {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      movement.current = { id, from: button.getBoundingClientRect() }
    }
    onOrder(next)
  }

  useLayoutEffect(() => {
    const pending = movement.current
    movement.current = null
    if (!pending) return
    const tile = Array.from(tiles.current?.querySelectorAll<HTMLButtonElement>('button[data-tile]') ?? [])
      .find(button => button.dataset.tile === pending.id)
    if (!tile?.animate) return
    const to = tile.getBoundingClientRect()
    const dx = pending.from.left - to.left
    const dy = pending.from.top - to.top
    tile.animate([
      { transform: `translate(${dx}px,${dy}px) scale(.96)`, zIndex: 2 },
      { transform: 'translate(0,0)', zIndex: 2 },
    ], { duration: 230, easing: 'cubic-bezier(.22,.85,.3,1)' })
  }, [order])

  const labels = new Map(exercise.options.map(({ id, text }) => [id, text]))
  const tileLabels = new Map(bank.map(({ id, text }) => [id, wordTokenLabel(text)]))
  const checked = score !== undefined
  const ready = wordOrderReady(exercise, order.length, bank)
  const atLimit = order.length >= wordOrderTileLimit(exercise, bank)

  return <div className="word-order" ref={tiles}>
    <div className="fill-in-blank__heading"><h2 className="lesson-accent-heading">{promptLabel(exercise.instruction ?? exerciseLabels.wordOrder)}</h2>{reference}</div>
    {exercise.context && <p>{exercise.context}</p>}
    <QuestionPrompt text={exercise.prompt} plain={exercise.silent} language={exercise.promptLanguage ?? exercise.book?.language ?? 'ru'} onPlayAudio={onPlayAudio} />
    <div className="word-order__answer" role="group" aria-label="Собранное предложение"
      data-result={checked ? (score ? 'correct' : 'incorrect') : undefined}>
      {!order.length && <span className="order-guide">Выбирай слова снизу</span>}
      {order.map((id) => <button className="lesson-option word-order__chip" type="button" key={id} data-tile={id} lang="et"
        disabled={checked} onClick={event => move(event.currentTarget, id, order.filter((part) => part !== id))}>{tileLabels.get(id)}</button>)}
    </div>
    <div className="word-order__bank" role="group" aria-label="Банк слов">
      {bank.map(({ id }) => order.includes(id)
        ? <span key={id} className="lesson-option word-order__chip word-order__placeholder" aria-hidden="true"><span>{tileLabels.get(id)}</span></span>
        : <button key={id} data-tile={id} className="lesson-option word-order__chip" type="button" lang="et" disabled={checked || atLimit}
          onClick={event => move(event.currentTarget, id, [...order, id])}>{tileLabels.get(id)}</button>)}
    </div>
    <ChoiceActionPanel target={actionTarget} ready={ready} score={score}
      correctAnswer={exercise.order.map((id) => labels.get(id)).join(' ')} onCheck={onCheck} onContinue={onContinue} />
  </div>
}
