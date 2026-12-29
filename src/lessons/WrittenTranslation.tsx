import { useEffect, useId, useRef } from 'react'
import { normalizeTranslation } from './engine'
import type { FreeTextTranslation } from './engine'
import { exerciseLabels, promptLabel } from './lessonTemplates'
import { QuestionPrompt } from './QuestionPrompt'
import { ChoiceActionPanel } from './ExerciseActionPanel'

export function WrittenTranslation({ exercise, selected, score, actionTarget, onSelect, onCheck, onContinue }: {
  exercise: FreeTextTranslation; selected?: string; score?: number; actionTarget: HTMLDivElement | null
  onSelect: (input: string) => void; onCheck: () => void; onContinue: () => void
}) {
  const field = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const ready = Boolean(normalizeTranslation(selected ?? ''))
  useEffect(() => {
    const input = field.current
    const reader = input?.closest<HTMLElement>('.lesson-reader')
    const viewport = window.visualViewport
    if (!input || !reader || !viewport) return
    const resize = () => {
      if (document.activeElement !== input) return
      reader.style.setProperty('--reader-visible-height', `${viewport.height}px`)
      input.scrollIntoView({ block: 'nearest' })
    }
    const clear = () => reader.style.removeProperty('--reader-visible-height')
    viewport.addEventListener('resize', resize)
    input.addEventListener('blur', clear)
    return () => {
      viewport.removeEventListener('resize', resize)
      input.removeEventListener('blur', clear)
      clear()
    }
  }, [])
  function check() {
    field.current?.blur()
    onCheck()
  }
  return <form className="word-order" onSubmit={(event) => {
    event.preventDefault()
    if (ready && score === undefined) check()
  }}>
    <h2 className="lesson-accent-heading">{promptLabel(exercise.gap ? exerciseLabels.fillBlank : exerciseLabels.freeText)}</h2>
    {exercise.context && <p>{exercise.context}</p>}
    <QuestionPrompt text={exercise.prompt} language={exercise.gap ? "et" : "ru"} plain />
    <label className="reader-instruction" htmlFor={inputId}>На эстонском</label>
    <input ref={field} className="reader-translation-input" id={inputId} lang="et" type="text"
      value={selected ?? ''} onChange={(event) => onSelect(event.target.value)}
      readOnly={score !== undefined} autoComplete="off" autoCorrect="off" autoCapitalize="none"
      spellCheck={false} enterKeyHint="done" maxLength={240} />
    <ChoiceActionPanel target={actionTarget} ready={ready} score={score}
      correctAnswer={exercise.acceptedAnswers.join(' / ')} onCheck={check} onContinue={onContinue} />
  </form>
}
