import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sortByEstonian } from '../src/domain/wordOrder.ts'
import { answerIsCorrect, wordOrderReady } from '../src/lessons/engine.ts'
import { sentenceOrder, shuffledWordBank, wordOrderBank, wordOrderSequences, wordTokenLabel } from '../src/lessons/wordBank.ts'

test('orders Estonian words with Õ, Ä, Ö and Ü after V and keeps the input order intact', () => {
  const input = ['ülikool', 'öö', 'õun', 'aed', 'või', 'ämber', 'zebra', 'sõna', 'šokolaad', 'taim', 'žanr']
  const words = input.map((estonian, index) => ({ estonian, russian: String(index) }))

  assert.deepEqual(sortByEstonian(words).map(({ estonian }) => estonian),
    ['aed', 'sõna', 'šokolaad', 'zebra', 'žanr', 'taim', 'või', 'õun', 'ämber', 'öö', 'ülikool'])
  assert.deepEqual(words.map(({ estonian }) => estonian), input)
})

test('keeps separate meanings of an identical spelling in their original order', () => {
  const meanings = [{ estonian: 'või', russian: 'или' }, { estonian: 'või', russian: 'масло' }]
  assert.deepEqual(sortByEstonian(meanings), meanings)
})

test('Word Order labels remove punctuation and case while preserving spelling and internal connectors', () => {
  for (const [original, label] of [
    ['Ma', 'ma'], ['Kas', 'kas'], ['Tere!', 'tere'], ['aru,', 'aru'],
    ['räägi.', 'räägi'], ['keelt?', 'keelt'], ['„ÕÄÖÜ“:;', 'õäöü'],
    ['…—!', ''], ['–Tere-Tere!', 'tere-tere'], ['„Rock’n’roll“', 'rock’n’roll'],
    ["'O'NEILL'", "o'neill"], ['(Sõna‑sõna)', 'sõna‑sõna'], ['O\u0303un!', 'õun'],
  ]) assert.equal(wordTokenLabel(original), label)
})

test('Word Order grades normalized words in order and counts each repeated word separately', () => {
  const question = sentenceOrder('punctuation', 'Проверьте', ['Õun, õun — ja öö!'])
  question.options.push({ id: 'upper', text: 'ÕUN?' }, { id: 'wrong', text: 'oun' })
  const [first, second, dash, conjunction, last] = question.order
  assert.ok(wordOrderReady(question, 4))
  assert.equal(wordOrderReady(question, 5), false)
  assert.ok(answerIsCorrect(question, [second, first, conjunction, last]))
  assert.ok(answerIsCorrect(question, ['upper', second, conjunction, last]))
  assert.equal(answerIsCorrect(question, [first, first, conjunction, last]), false)
  assert.equal(answerIsCorrect(question, [first, conjunction, last]), false)
  assert.equal(answerIsCorrect(question, [first, conjunction, second, last]), false)
  assert.equal(answerIsCorrect(question, ['wrong', second, conjunction, last]), false)
  assert.equal(answerIsCorrect(question, [dash, second, conjunction, last]), false)
  assert.ok(shuffledWordBank(question.id, question.options, question.order).every(({ id }) => id !== dash))
  assert.equal(question.order.map((id) => question.options.find((option) => option.id === id).text).join(' '), 'Õun, õun — ja öö!')
})

test('Word Order chooses a complete variant without mixing vocabulary or quote variants', () => {
  const exercise = sentenceOrder('fixture', 'Как это сказать?', [
    'Ma ütlen „õun“ ja „õun“.', 'Ma ütlen «õun» ja "õun".', 'Ma ütlen „яблоко“.', 'Ma ütlen „pirn“.',
  ])
  const sequences = wordOrderSequences(exercise)
  assert.equal(sequences.length, 3)
  assert.ok(exercise.options.every(({ text }) => !/\p{Script=Cyrillic}/u.test(text)))
  assert.throws(() => sentenceOrder('invalid', 'Как это сказать?', ['«яблоко»']), /requires an Estonian answer/)
  for (const answer of sequences) {
    const bank = wordOrderBank(exercise, answer, 'test')
    assert.deepEqual(bank.map(({ id }) => id).sort(), [...answer].sort())
    assert.ok(answerIsCorrect(exercise, answer))
    assert.equal(new Set(bank.map(({ id }) => id)).size, bank.length)
  }
  assert.equal(sequences[0].filter((id) => wordTokenLabel(exercise.options.find((entry) => entry.id === id).text) === 'õun').length, 2)
  for (const seed of ['', 'a', 'b', 'c']) {
    const bank = wordOrderBank(exercise, [], seed)
    const ids = new Set(bank.map(({ id }) => id))
    assert.ok(sequences.some((answer) => answer.length === ids.size && answer.every((id) => ids.has(id))))
    assert.deepEqual(wordOrderBank(exercise, [bank[0].id], seed), bank)
  }
})
