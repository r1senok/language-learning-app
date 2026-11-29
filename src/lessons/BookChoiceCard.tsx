import { MultipleChoiceCard } from './MultipleChoiceCard'
import { FillInBlank } from './FillInBlank'
import { WrittenTranslation } from './WrittenTranslation'
import { WordOrder } from './WordOrder'
import type { ReactNode } from 'react'
import { isFillBlank, isMultipleChoice } from './lessonTemplates'
import type { FillBlank, FreeTextTranslation, MultipleChoice, Option, WordOrderExercise } from './engine'

export function BookChoiceCard({ exercise, order, bank, reference, onOrder, ...choice }: {
  actionTarget: HTMLDivElement | null; exercise: FillBlank | MultipleChoice | WordOrderExercise | FreeTextTranslation
  attemptSeed: string; onPlayAudio?: (text: string) => void; reference?: ReactNode; selected?: string; order: string[]; bank: Option[]; score?: number
  onSelect: (option: string) => void; onOrder: (order: string[]) => void
  onCheck: () => void; onContinue: () => void
}) {
  if (exercise.kind === 'free_text_translation') return <WrittenTranslation exercise={exercise} {...choice} />
  if (isFillBlank(exercise)) return <FillInBlank exercise={exercise} reference={reference} {...choice} />
  if (exercise.kind === 'word_order') return <WordOrder exercise={exercise} order={order} bank={bank} reference={reference} onOrder={onOrder} {...choice} />
  if (isMultipleChoice(exercise)) return <MultipleChoiceCard exercise={exercise} {...choice} />
  return null
}
