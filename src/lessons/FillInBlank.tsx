import { shuffledOptions } from './wordBank'
import type { ReactNode } from 'react'
import { exerciseLabels, promptLabel } from './lessonTemplates'
import { AnswerGrid } from './AnswerGrid'
import { ChoiceActionPanel } from './ExerciseActionPanel'
import type { FillBlank, MultipleChoice } from './engine'

export function FillInBlank({ exercise, attemptSeed, reference, actionTarget, selected, score, onSelect, onCheck, onContinue }: {
  exercise: FillBlank | MultipleChoice; attemptSeed: string; reference?: ReactNode; actionTarget: HTMLDivElement | null
  selected?: string; score?: number; onSelect: (id: string) => void; onCheck: () => void; onContinue: () => void
}) {
  const sentence = (exercise.kind === 'fill_blank' ? exercise.sentence : undefined) ?? (() => {
    const gap = exercise.prompt.search(/…|\.{3}/)
    if (gap < 0) return { before: exercise.prompt + ' ', after: '' }
    return { before: exercise.prompt.slice(0, gap), after: exercise.prompt.slice(gap + (exercise.prompt[gap] === '…' ? 1 : 3)) }
  })()
  const accepted = (exercise.kind === 'multiple_choice' ? exercise.accepted : undefined) ?? [exercise.correct]
  const displayed = score === 0 ? accepted[0] : selected
  const selectedText = exercise.options.find(({ id }) => id === displayed)?.text
  const correctAnswer = accepted.map((id) => exercise.options.find((option) => option.id === id)?.text).filter(Boolean).join(' / ')

  return <div className="fill-in-blank">
    <div className="fill-in-blank__heading">
      <h2 className="lesson-accent-heading">{promptLabel(exerciseLabels.fillBlank)}</h2>
      {reference}
    </div>
    {exercise.kind === 'fill_blank' && exercise.context && <p>{exercise.context}</p>}
    <p className="book-choice-prompt fill-in-blank__sentence"
      lang={exercise.kind === 'multiple_choice' ? exercise.book?.language : exercise.sentence ? 'et' : undefined}>
      {sentence.before}<strong key={displayed} className="reader-accent" data-checked={score !== undefined} data-filled={!!displayed} lang="et">{selectedText ?? '...'}</strong>{sentence.after}
    </p>
    <AnswerGrid options={shuffledOptions(exercise.options, `${attemptSeed}:${exercise.id}`)} language="et" selected={selected} checked={score !== undefined}
      result={(id) => score === undefined ? undefined : id === selected ? (score ? 'correct' : 'incorrect')
        : !score && accepted.includes(id) ? 'correct' : undefined}
      onSelect={onSelect} />
    <ChoiceActionPanel target={actionTarget} ready={Boolean(selected)} score={score} correctAnswer={correctAnswer}
      onCheck={onCheck} onContinue={onContinue} />
  </div>
}
