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
  const labels = new Map(options.map(({ id, text }) => [id, text]))
  const expected = answer.map((id) => labels.get(id))
  const isStraightAnswer = (bank: Option[]) => bank.length === expected.length && bank.length > 2 &&
    (bank.every(({ text }, i) => text === expected[i]) ||
      bank.every(({ text }, i) => text === expected[expected.length - 1 - i]))
  let bank = shuffledOptions(options, `${attemptSeed}:${questionId}`)
  for (let retry = 0; retry < 12 && isStraightAnswer(bank); retry++) {
    bank = shuffledOptions(options, `${attemptSeed}:${questionId}:${retry}`)
  }
  return bank
}

export function wordTokenLabel(text: string, terminal: boolean) {
  return terminal ? text.replace(/[.!?]+$/u, '') || text : text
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
