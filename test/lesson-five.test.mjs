import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerIsCorrect, completeLesson, courseProgress, emptyProgress, markAnswer } from '../src/lessons/engine.ts'
import { mapLessonAccess } from '../src/lessons/learningPath.ts'
import { openLesson, readLessonProgress } from '../src/lessons/lessonModel.ts'
import { publishedLessons } from '../src/lessons/readerContent.ts'
import { fifthLesson, reviewFive } from '../src/lessons/tereLessonFive.ts'
import { estonianNumber } from '../src/lessons/tereLessonFiveNumbers.ts'
import { lessonFiveVocabulary } from '../src/lessons/tereLessonFiveVocabulary.ts'
import { findLessonCatalogWord } from '../src/lessons/lessonVocabulary.ts'
import { wordOrderBank, wordOrderSequences, wordTokenLabel } from '../src/lessons/wordBank.ts'

const exercises = (lesson) => lesson.parts.flatMap((part) => part.exercises ?? [])
const graded = (lesson) => exercises(lesson).filter(({ kind }) => kind !== 'word_intro')

test('Estonian number formation follows the examples and preserves accents', () => {
  for (const [value, expected] of [
    [0, 'null'], [1, 'üks'], [9, 'üheksa'], [10, 'kümme'], [11, 'üksteist'], [12, 'kaksteist'], [14, 'neliteist'],
    [17, 'seitseteist'], [19, 'üheksateist'], [20, 'kakskümmend'], [22, 'kakskümmend kaks'], [27, 'kakskümmend seitse'],
    [35, 'kolmkümmend viis'], [40, 'nelikümmend'], [48, 'nelikümmend kaheksa'], [52, 'viiskümmend kaks'], [99, 'üheksakümmend üheksa'],
    [100, 'sada'], [101, 'sada üks'], [200, 'kakssada'], [201, 'kakssada üks'], [300, 'kolmsada'],
    [400, 'nelisada'], [500, 'viissada'], [999, 'üheksasada üheksakümmend üheksa'], [1000, 'tuhat'], [2000, 'kaks tuhat'],
  ]) assert.equal(estonianNumber(value), expected)
  for (const invalid of [-1, 2001, NaN, 1.5]) assert.throws(() => estonianNumber(invalid), RangeError)
})

test('the published plan has 154 questions and preserves book exclusions and review keys', () => {
  assert.ok(publishedLessons.includes(fifthLesson) && publishedLessons.includes(reviewFive))
  assert.equal(fifthLesson.parts.length, 36)
  assert.equal(graded(fifthLesson).length, 154)
  assert.deepEqual(fifthLesson.parts.find(({ partId }) => partId === 'ex07-dialogues').panels[1].dialogues
    .map((turns) => turns.length), [4, 5, 5, 4, 3])
  assert.deepEqual(fifthLesson.deferredSources.filter(({ reason }) => reason === 'requires_missing_image')
    .map(({ exercise }) => exercise), ['4', '6', '18', '20'])
  assert.deepEqual(reviewFive.parts.map(({ exercises }) => exercises.length), [10, 2, 6, 24])
  assert.equal(reviewFive.deferredSources[0].medium, 'missing_answer_key')
  for (const lesson of [fifthLesson, reviewFive]) {
    const ids = exercises(lesson).map(({ id }) => id)
    assert.equal(new Set(ids).size, ids.length)
  }
})

test('every assessed answer is reachable, including duplicate tokens and official alternatives', () => {
  for (const exercise of [...graded(fifthLesson), ...graded(reviewFive)]) {
    if (exercise.kind === 'word_order') {
      const expected = wordOrderSequences(exercise)
      const bank = wordOrderBank(exercise, [], 'lesson-five')
      assert.ok(expected.some((order) => order.length + 3 === bank.length && order.every((id) => bank.some((option) => option.id === id))))
      for (const order of expected) assert.ok(answerIsCorrect(exercise, order), exercise.id)
    } else {
      const accepted = exercise.accepted ?? [exercise.correct]
      for (const answer of accepted) {
        assert.ok(exercise.options.some(({ id }) => id === answer), exercise.id)
        assert.ok(answerIsCorrect(exercise, [answer]), exercise.id)
      }
    }
  }
  const repeated = graded(reviewFive).find(({ id }) => id === 'review-5-dialogue-2-q1')
  const bank = wordOrderBank(repeated, [], 'duplicate')
  const see = bank.filter(({ text }) => wordTokenLabel(text) === 'see')
  assert.equal(see.length, 5)
  assert.equal(new Set(see.map(({ id }) => id)).size, 5)
  assert.equal(answerIsCorrect(repeated, Array(repeated.order.length).fill(repeated.order[0])), false)
})

test('Lesson 5 access chains its checkpoints without closing earlier lessons', () => {
  assert.equal(fifthLesson.requiresCompletion, 'tere-a1-review-04')
  assert.equal(reviewFive.requiresCompletion, fifthLesson.id)
  assert.equal(reviewFive.requiredBeforeLesson, 6)
  assert.equal(mapLessonAccess(true, true, false, false), 'available')
  for (const node of [fifthLesson, reviewFive]) {
    assert.equal(mapLessonAccess(true, node.premium, false, false, node.enforcePrerequisite), 'prerequisite_locked')
    assert.equal(mapLessonAccess(true, node.premium, false, true, node.enforcePrerequisite), 'available')
  }
  assert.equal(mapLessonAccess(false, true, false, true, reviewFive.enforcePrerequisite), 'unpublished')
})

test('number introductions are manual and existing catalog records are reused', () => {
  const numberCards = fifthLesson.parts[0].exercises
  assert.deepEqual(numberCards.map(({ word }) => word.numericValue), Array.from({ length: 11 }, (_, i) => i))
  assert.equal(lessonFiveVocabulary.length, 36)
  assert.equal(fifthLesson.autoStudyCatalogIds.length, 25)
  const firstWord = numberCards[0].word
  const existing = { catalogId: 'published-id', estonian: 'null' }
  assert.equal(findLessonCatalogWord(firstWord, [existing]), existing)
  assert.equal(findLessonCatalogWord(firstWord, [{ ...existing, personalId: 'private' }]), undefined)
})

test('resuming a saved numeric draft preserves previous points and completion is counted once', () => {
  const part = fifthLesson.parts.find(({ partId }) => partId === 'compound-order')
  const question = part.exercises[0]
  const earlier = graded(fifthLesson)[0]
  const active = openLesson(fifthLesson, { ...emptyProgress(), stepId: part.partId })
  const before = markAnswer(active, earlier, [earlier.correct], exercises(fifthLesson), false, true)
  const state = { ...before, choiceDraft: { exerciseId: question.id, optionId: '', order: [question.order[0]] } }
  const restored = readLessonProgress(fifthLesson, { getItem: () => JSON.stringify(state) })
  assert.equal(openLesson(fifthLesson, restored).stepId, part.partId)
  assert.deepEqual(restored.choiceDraft, state.choiceDraft)
  assert.equal(restored.attempt[earlier.id], 1)
  const complete = completeLesson({ ...restored, stepId: '@result',
    attempt: Object.fromEntries(exercises(fifthLesson).map(({ id }) => [id, 1])) }, exercises(fifthLesson), false)
  assert.equal(complete.history[active.activeAttempt.id].summary.total, 154)
  assert.equal(courseProgress(complete).completed, true)
  assert.equal(completeLesson(complete, exercises(fifthLesson), false), complete)
})
