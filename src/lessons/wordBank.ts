import type { Option, WordOrderExercise } from './engine.ts'

export function shuffledOptions<T>(items: readonly T[], key: string, pickIndex = (value: number, size: number) => Math.floor(value / 2 ** 32 * size)) {
  let seed = 2166136261
  for (const letter of key) seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619)
  const shuffled = [...items]
  for (let i = shuffled.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const j = pickIndex(seed, i + 1)
    const item = shuffled[i]
    shuffled[i] = shuffled[j]
    shuffled[j] = item
  }
  return shuffled
}

export function shuffledWordBank(questionId: string, options: Option[], answer: string[], attemptSeed = '') {
  const labels = new Map(options.map(({ id, text }) => [id, wordTokenLabel(text)]))
  const words = options.filter(({ id }) => labels.get(id))
  const expected = answer.map((id) => labels.get(id)).filter(Boolean)
  const isStraightAnswer = (bank: Option[]) => bank.length === expected.length && bank.length > 2 &&
    (bank.every(({ id }, i) => labels.get(id) === expected[i]) ||
      bank.every(({ id }, i) => labels.get(id) === expected[expected.length - 1 - i]))
  let bank = shuffledOptions(words, `${attemptSeed}:${questionId}`)
  for (let retry = 0; retry < 12 && isStraightAnswer(bank); retry++) {
    bank = shuffledOptions(words, `${attemptSeed}:${questionId}:${retry}`)
  }
  return bank
}

export function wordTokenLabel(text: string) {
  // Match words with internal connectors before stripping individual punctuation marks.
  return text.normalize('NFC').toLocaleLowerCase('et').replace(
    /[\p{L}\p{M}\p{N}]+(?:[-‐‑'’][\p{L}\p{M}\p{N}]+)*|\p{P}/gu,
    (part) => /^\p{P}$/u.test(part) ? '' : part,
  ).trim()
}

function isStudyWord(label: string) {
  return /\p{Script=Latin}/u.test(label) && /^[\p{Script=Latin}\p{M}\p{N}'’‐‑-]+$/u.test(label)
}

export function wordOrderSequences(exercise: WordOrderExercise) {
  const labels = new Map(exercise.options.map(({ id, text }) => [id, wordTokenLabel(text)]))
  return [exercise.order, ...exercise.alternativeOrders ?? []]
    .map((sequence) => sequence.filter((id) => labels.get(id) !== ''))
    .filter((sequence) => sequence.length > 0 && sequence.every((id) => isStudyWord(labels.get(id) ?? '')))
}

export function wordOrderTileLimit(exercise: WordOrderExercise, bank: Option[]) {
  return Math.max(0, bank.length - (exercise.distractors?.length ?? 0))
}

export function wordOrderBank(exercise: WordOrderExercise, selected: string[], attemptSeed = '') {
  const { id, options } = exercise
  const sequences = wordOrderSequences(exercise)
  const candidates = shuffledOptions(sequences, `${attemptSeed}:${id}:variant`)
  const selectedIds = new Set(selected)
  const sequence = candidates.reduce<string[]>((best, candidate) =>
    candidate.filter((id) => selectedIds.has(id)).length > best.filter((id) => selectedIds.has(id)).length
      ? candidate : best, candidates[0] ?? [])
  const ids = new Set(sequence)
  const tiles = options.filter((option) => ids.has(option.id))
  const distractors = exercise.distractors?.map((text, index) => ({ id: `distractor-${index + 1}`, text })) ?? []
  return shuffledWordBank(id, [...tiles, ...distractors], sequence, attemptSeed)
}

export function sentenceOrder(id: string, prompt: string, answers: string[], source: WordOrderExercise['source'], context?: string): WordOrderExercise {
  const bank: WordOrderExercise['options'] = []
  const variants = answers.map((answer) => ({ answer, words: answer.trim().split(/\s+/u) }))
    .filter(({ words }) => {
      const labels = words.map(wordTokenLabel).filter(Boolean)
      return labels.length > 0 && labels.every(isStudyWord)
    })
  if (variants.length === 0) throw new Error(`Word Order exercise ${id} requires an Estonian answer`)

  const orders = variants.map(({ words }) => {
    const used = new Set<string>()
    return words.map((text) => {
      const token = bank.find((entry) => entry.text === text && !used.has(entry.id)) ?? { id: `token-${bank.length + 1}`, text }
      if (!bank.includes(token)) bank.push(token)
      used.add(token.id)
      return token.id
    })
  })
  return { id, source, prompt, explanation: variants.map(({ answer }) => answer).join(' / '), context, silent: true,
    kind: 'word_order', options: bank, order: orders[0], alternativeOrders: orders.slice(1) }
}
