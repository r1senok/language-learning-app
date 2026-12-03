import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exercises as legacyExercises } from '../src/lessons/course.ts'
import { publishedLessons } from '../src/lessons/readerContent.ts'
import { wordOrderDistractors } from '../src/lessons/wordOrderDistractors.ts'
import { sortByEstonian } from '../src/domain/wordOrder.ts'
import { answerIsCorrect, loadLesson, wordOrderReady } from '../src/lessons/engine.ts'
import { sentenceOrder, shuffledWordBank, wordOrderBank, wordOrderSequences, wordOrderTileLimit, wordTokenLabel } from '../src/lessons/wordBank.ts'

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

test('three distractors stay in the bank across shuffles and are never required for a correct answer', () => {
  for (const phrase of ['See on minu perekonnanimi.', 'Ma tean, et nad kohtuvad pool viis.']) {
    const exercise = { ...sentenceOrder('with-distractors', '', [phrase]), distractors: ['teie', 'tuleb', 'kaheksa'] }
    const bank = wordOrderBank(exercise, [], 'a')
    const answer = wordOrderSequences(exercise)[0]
    const wrong = bank.find(({ text }) => text === 'tuleb').id
    assert.equal(bank.length, phrase.startsWith('See') ? 7 : 10)
    assert.equal(wordOrderTileLimit(exercise, bank), answer.length)
    assert.ok(wordOrderReady(exercise, answer.length, bank))
    assert.ok(!wordOrderReady(exercise, bank.length, bank))
    assert.ok(answerIsCorrect(exercise, answer))
    assert.ok(!answerIsCorrect(exercise, [...answer, wrong]))
    assert.ok(!answerIsCorrect(exercise, [wrong, ...answer.slice(1)]))
    const next = wordOrderBank(exercise, [], 'b').map(({ id }) => id)
    assert.deepEqual([...next].sort(), bank.map(({ id }) => id).sort())
    assert.notDeepEqual(next, bank.map(({ id }) => id))
    assert.deepEqual(wordOrderBank(exercise, [wrong], 'a'), bank)
  }
})

test('old saved attempts, scores and correct tile IDs survive when the bank grows', () => {
  const draftExercise = publishedLessons[0].parts.flatMap(({ exercises }) => exercises ?? [])
    .find(({ id }) => id === 'exercise-16-3')
  const ids = wordOrderSequences(draftExercise)[0]
  const snapshot = { best: { 'exercise-16-1': 1 }, attempt: { 'exercise-16-1': 1 }, pending: {},
    attemptSeed: 'old', stepId: 'sentence-translation',
    choiceDraft: { exerciseId: draftExercise.id, optionId: '', order: ids.slice(0, 2) } }
  const restored = loadLesson('lesson', ['exercise-16-1', draftExercise.id], { getItem: () => JSON.stringify(snapshot) })
  assert.deepEqual(restored.best, snapshot.best)
  assert.deepEqual(restored.attempt, snapshot.attempt)
  assert.deepEqual(restored.choiceDraft, snapshot.choiceDraft)
  const bank = wordOrderBank(draftExercise, restored.choiceDraft.order, restored.attemptSeed)
  assert.ok(ids.every((id) => bank.some((tile) => tile.id === id)))
  assert.ok(answerIsCorrect(draftExercise, ids))
})

test('every published Word Order has three distinct foils attested in earlier material and retains all answer variants', () => {
  const known = new Set()
  const authoredIds = new Set()
  function collectWords(value) {
    if (typeof value === 'string') {
      for (const [word] of value.normalize('NFC').toLocaleLowerCase('et').matchAll(/[\p{Script=Latin}\p{M}]+(?:[-‐‑'’][\p{Script=Latin}\p{M}]+)*/gu)) known.add(word)
    } else if (value && typeof value === 'object') {
      for (const [key, entry] of Object.entries(value)) {
        if (!['distractors', 'options', 'id', 'partId', 'catalogId', 'kind', 'templateType', 'source'].includes(key)) collectWords(entry)
      }
    }
  }
  for (const lesson of publishedLessons) for (const part of lesson.parts) {
    for (const exercise of part.exercises ?? []) {
      if (exercise.kind !== 'word_order') continue
      authoredIds.add(exercise.id)
      assert.equal(exercise.distractors?.length, 3, exercise.id)
      assert.equal(new Set(exercise.distractors).size, 3, exercise.id)
      const sequences = wordOrderSequences(exercise)
      const labels = new Map(exercise.options.map(({ id, text }) => [id, wordTokenLabel(text)]))
      const accepted = new Set(sequences.flat().map((id) => labels.get(id)))
      for (const word of exercise.distractors) {
        assert.equal(word, wordTokenLabel(word), exercise.id)
        assert.ok(known.has(word), `${exercise.id}: ${word} is missing from preceding material`)
        assert.ok(!accepted.has(word), `${exercise.id}: ${word} is part of an accepted answer`)
      }
      for (const sequence of sequences) {
        const bank = wordOrderBank(exercise, sequence, 'audit')
        const ids = new Set(bank.map(({ id }) => id))
        assert.equal(ids.size, bank.length, exercise.id)
        assert.ok(sequences.some((candidate) =>
          candidate.length + 3 === bank.length && candidate.every((id) => ids.has(id))), exercise.id)
        assert.ok(sequence.every((id) => ids.has(id)), exercise.id)
        assert.ok(answerIsCorrect(exercise, sequence), exercise.id)
      }
    }
    collectWords(part)
    for (const exercise of part.exercises ?? []) {
      if (exercise.kind === 'multiple_choice' || exercise.kind === 'fill_blank') {
        const correct = exercise.accepted ?? [exercise.correct]
        collectWords(exercise.options.filter(({ id }) => correct.includes(id)).map(({ text }) => text))
      }
    }
  }
  for (const exercise of legacyExercises.filter(({ kind }) => kind === 'word_order')) {
    authoredIds.add(exercise.id)
    assert.equal(exercise.distractors?.length, 3, exercise.id)
  }
  for (const id of Object.keys(wordOrderDistractors)) assert.ok(authoredIds.has(id), `Orphan distractors: ${id}`)
})

test('short and long accepted versions remain usable with their own bank size', () => {
  const exercise = { ...sentenceOrder('different-lengths', '', ['Ma tulen kell üks.', 'Ma tulen umbes kell üks.']),
    distractors: ['te', 'tulete', 'kaks'] }
  const [short, long] = wordOrderSequences(exercise)
  const longBank = wordOrderBank(exercise, long, 'attempt')
  assert.equal(wordOrderTileLimit(exercise, longBank), long.length)
  assert.ok(wordOrderReady(exercise, short.length, longBank))
  assert.ok(wordOrderReady(exercise, long.length, longBank))
  const shortBank = ['a', 'b', 'c', 'd'].map((seed) => wordOrderBank(exercise, [], seed))
    .find((bank) => bank.length === short.length + 3)
  assert.ok(shortBank)
  assert.ok(wordOrderReady(exercise, short.length, shortBank))
  assert.ok(!wordOrderReady(exercise, long.length, shortBank))
})
