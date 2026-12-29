import { shuffledOptions } from './wordBank.ts'
import type { BookChoice, Exercise, FillBlank, FreeTextTranslation, MultipleChoice, WordOrderExercise } from './engine.ts'

export const exerciseLabels = {
  phrasesIntro: 'Начнём!', phrasesTitle: 'Знакомство с фразами',
  wordIntro: 'Вы знаете это слово?', multipleChoice: 'Выберите ответ', translationChoice: 'Выберите перевод',
  matchingPairs: 'Соедините', fillBlank: 'Заполните пропуск', wordOrder: 'Переведите предложение',
  freeText: 'Напишите перевод', questionChoice: 'Выберите вопрос',
} as const

export function exerciseTemplate(exercise: { kind: string; book?: { mode?: string } }) {
  switch (exercise.kind) {
    case 'multiple_choice': {
      const mode = exercise.book?.mode
      if (mode === 'gap') return 'fill_blank'
      if (mode === undefined || mode === 'translate') return 'multiple_choice'
      return 'unsupported'
    }
    case 'word_intro': return 'word_intro'
    case 'matching_pairs': return 'matching_pairs'
    case 'fill_blank': return 'fill_blank'
    case 'free_text_translation': return 'free_text_translation'
    case 'word_order': return 'word_order'
    default: return 'unsupported'
  }
}

export function isMultipleChoice(exercise?: Exercise): exercise is MultipleChoice {
  return exercise?.kind === 'multiple_choice' && exerciseTemplate(exercise) === 'multiple_choice'
}

export function isFillBlank(exercise?: Exercise): exercise is FillBlank | (BookChoice & { book: { mode: 'gap' } }) {
  return !!exercise && exerciseTemplate(exercise) === 'fill_blank'
}

export function usesChoiceDraft(exercise?: Exercise): exercise is MultipleChoice | WordOrderExercise | FillBlank | FreeTextTranslation {
  return isFillBlank(exercise) || isMultipleChoice(exercise) || exercise?.kind === 'word_order' || exercise?.kind === 'free_text_translation'
}

export function multipleChoiceView(exercise: MultipleChoice) {
  const presentation = exercise.presentation ?? (exercise.book?.mode === 'translate' ? { kind: 'speech' as const } : { kind: 'text' as const })
  return {
    optionSize: exercise.options.length > 4 ? 'compact' : 'large',
    instruction: exercise.instruction ?? exercise.book?.heading ?? exerciseLabels.multipleChoice,
    language: exercise.promptLanguage ?? exercise.book?.language,
    optionLanguage: exercise.optionLanguage ?? (exercise.book ? 'et' : undefined),
    presentation: presentation.kind === 'speech'
      ? { kind: 'speech' as const, silent: presentation.silent, characterSrc: presentation.characterSrc }
      : { kind: 'text' as const },
    answerText: exercise.showCorrectAnswer === false ? undefined :
      (exercise.accepted ?? [exercise.correct]).map((id) => exercise.options.find((option) => option.id === id)?.text)
        .filter(Boolean).join(' / '),
  }
}

export function multipleChoiceState(exercise: MultipleChoice, id: string, selected?: string, score?: number) {
  if (score === undefined) return id === selected ? 'selected' : undefined
  if (score === 1) return id === selected ? 'correct' : undefined
  if (id === selected) return 'incorrect'
  return (exercise.accepted ?? [exercise.correct]).includes(id) ? 'correct' : undefined
}

export function multipleChoiceOptions(exercise: MultipleChoice, seed: string, selected?: string) {
  const key = `${seed}:${exercise.id}`
  const pool = shuffledOptions(exercise.options, key)
  if (!exercise.optionLimit) return pool
  const accepted = new Set(exercise.accepted ?? [exercise.correct])
  const required = pool.filter(({ id }) => accepted.has(id))
  const distractors = pool.filter(({ id }) => !accepted.has(id))
  const count = Math.max(0, exercise.optionLimit - required.length)
  const chosen = distractors.slice(0, count)
  const legacy = distractors.find(({ id }) => id === selected)
  if (legacy && count > 0 && !chosen.includes(legacy)) chosen[count - 1] = legacy
  const visible = new Set([...required, ...chosen])
  return pool.filter((option) => visible.has(option))
}

// Keep source instructions in the lesson data. Only adapt interface labels.
const prompts = new Map<string,string>([
  [exerciseLabels.wordIntro, 'Знаешь это слово?'],
  [exerciseLabels.multipleChoice, 'Выбери ответ'],
  [exerciseLabels.translationChoice, 'Выбери перевод'],
  [exerciseLabels.matchingPairs, 'Найди пары'],
  [exerciseLabels.fillBlank, 'Вставь слово'],
  [exerciseLabels.wordOrder, 'Собери фразу'],
  [exerciseLabels.freeText, 'Напиши перевод'],
  [exerciseLabels.questionChoice, 'Выбери вопрос'],
  ['Сопоставьте короткую и полную формы', 'Соедини короткие и полные формы'],
  ['Составьте вопрос о принадлежности', 'Спроси, кому это принадлежит'],
  ['Ответьте на вопрос', 'Ответь на вопрос'],
  ['Соберите число из слов', 'Собери число из слов'],
  ['Выберите выражение времени', 'Выбери время'],
])

export function promptLabel(text: string) {
  return prompts.get(text) ?? text
}
