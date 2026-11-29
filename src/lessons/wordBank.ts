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

export function wordOrderSequences(exercise: WordOrderExercise) {
  const punctuation = new Set(exercise.options.filter(({ text }) => !wordTokenLabel(text)).map(({ id }) => id))
  return [exercise.order, ...exercise.alternativeOrders ?? []].map((sequence) =>
    sequence.filter((id) => !punctuation.has(id)))
}

export function sentenceOrder(id: string, prompt: string, answers: string[], source: WordOrderExercise['source'], context?: string): WordOrderExercise {
  const bank: WordOrderExercise['options'] = []
  const orders = answers.map((answer) => {
    const used = new Set<string>()
    return answer.split(' ').map((text) => {
      const token = bank.find((entry) => entry.text === text && !used.has(entry.id)) ?? { id: `token-${bank.length + 1}`, text }
      if (!bank.includes(token)) bank.push(token)
      used.add(token.id)
      return token.id
    })
  })
  return { id, source, prompt, explanation: answers.join(' / '), context, silent: true,
    kind: 'word_order', options: bank, order: orders[0], alternativeOrders: orders.slice(1) }
}
