import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fourthLesson, reviewFour } from '../src/lessons/tereLessonFour.ts'
import { reviewThree } from '../src/lessons/tereLessonThree.ts'
import { publishedLessons } from '../src/lessons/readerContent.ts'
import { lessonFourVocabulary } from '../src/lessons/tereLessonFourVocabulary.ts'
import { answerIsCorrect, completeLesson, courseProgress, emptyProgress, markAnswer, moveLessonStage } from '../src/lessons/engine.ts'
import { lessonAccess, mapLessonAccess } from '../src/lessons/learningPath.ts'
import { findLessonCatalogWord } from '../src/lessons/lessonVocabulary.ts'
import { nextPartId, openLesson, readLessonProgress } from '../src/lessons/lessonModel.ts'
import { checkRetry, continueRetry, reviewQuestions } from '../src/lessons/reviewQueue.ts'
import { wordOrderBank, wordOrderSequences } from '../src/lessons/wordBank.ts'

const exercises = fourthLesson.parts.flatMap((part) => part.exercises ?? [])
const review = reviewFour.parts.flatMap((part) => part.exercises ?? [])
const exerciseById = (id) => exercises.find((exercise) => exercise.id === id)

test('Lesson 4 follows the documented book order with 18 parts and 111 graded tasks', () => {
  assert.deepEqual(fourthLesson.parts.map((part) => part.templateType), [
    'phrases', 'word_intro', 'theory', 'word_intro', 'word_order', 'theory', 'word_intro', 'word_order', 'theory',
    'fill_blank', 'theory', 'fill_blank', 'word_order', 'theory', 'matching_pairs', 'fill_blank', 'fill_blank', 'word_order',
  ])
  assert.equal(fourthLesson.parts.length, 18)
  assert.equal(exercises.filter(({ kind }) => kind !== 'word_intro').length, 111)
  assert.equal(new Set(exercises.map(({ id }) => id)).size, exercises.length)
  assert.ok(exercises.filter(({ kind }) => kind !== 'word_intro').every(({ source }) => source.key === 216))
  const dialoguePanel = fourthLesson.parts[2].panels[1]
  assert.deepEqual(dialoguePanel.dialogues.map((turns) => turns.length), [10, 3, 7, 4, 5, 3])
  assert.equal(dialoguePanel.dialogues[5][0].speaker, 'Markus')
  assert.deepEqual(fourthLesson.deferredSources.filter(({ reason }) => reason === 'requires_missing_image')
    .map(({ exercise }) => exercise), ['4', '7', '14'])
  assert.deepEqual(exercises.filter(({ source }) => source.exercise === 9).map(({ source }) => source.item),
    Array.from({ length: 11 }, (_, i) => i + 2))
})

test('book forms, word banks, alternatives and dialogue checkpoint keys are graded locally', () => {
  for (const exercise of exercises) {
    if (exercise.kind === 'word_order') {
      const bank = wordOrderBank(exercise, [], 'lesson4-test')
      const bankIds = new Set(bank.map(({ id }) => id))
      const sequences = wordOrderSequences(exercise)
      assert.ok(sequences.some((sequence) => sequence.length + 3 === bank.length && sequence.every((id) => bankIds.has(id))))
      for (const sequence of sequences) assert.ok(answerIsCorrect(exercise, sequence))
    }
    if (exercise.kind === 'fill_blank') {
      assert.ok(exercise.options.some(({ id }) => id === exercise.correct))
      assert.ok(answerIsCorrect(exercise, [exercise.correct]))
    }
  }
  assert.equal(wordOrderSequences(exerciseById('l4-ex5-q3')).length, 2)
  assert.equal(exerciseById('l4-ex8-q18').correct, 'raamatud')
  assert.equal(exerciseById('l4-ex9-q11').correct, 'see')
  assert.deepEqual(exerciseById('l4-ex11-pairs').pairs.at(-1), { id: 'nende', left: 'nende', right: 'nende' })
  assert.deepEqual(reviewFour.parts.map(({ exercises }) => exercises.length), [5, 4, 7])
  assert.equal(review.length, 16)
  assert.equal(review.filter(({ context }) => context.includes('Head ööd! — Спокойной ночи!')).length, 1)
  assert.ok(review.every((question) => answerIsCorrect(question, [question.acceptedAnswers[0]])))
  assert.ok(answerIsCorrect(review[13], ['KUIDAS ON EESTI KEELES «ВСЕГО ДОБРОГО»?']))
  assert.equal(answerIsCorrect(review[12], ['Vaga hasti']), false)
})

test('the published Premium chain leaves Review 3 free and requires Review 4 before Lesson 5', () => {
  assert.ok(publishedLessons.includes(fourthLesson) && publishedLessons.includes(reviewFour))
  assert.equal(reviewThree.requiredBeforeLesson, 4)
  assert.equal(reviewThree.premium ?? reviewThree.number > 3, false)
  assert.equal(reviewFour.requiredBeforeLesson, 5)
  assert.equal(reviewFour.requiresCompletion, fourthLesson.id)
  for (const node of [fourthLesson, reviewFour]) {
    assert.equal(lessonAccess(true, node.premium, true, false), 'prerequisite_locked')
    assert.equal(lessonAccess(true, node.premium, false, true), 'premium_locked')
    assert.equal(lessonAccess(true, node.premium, true, true), 'available')
  }
})

test('the restored mid-lesson draft and retry preserve earlier points and completion for the checkpoint', () => {
  const part = 'ex08-plurals'
  const earlier = exerciseById('l4-ex5-q1')
  const target = exerciseById('l4-ex8-q1')
  let progress = openLesson(fourthLesson, emptyProgress())
  progress = markAnswer(progress, earlier, wordOrderSequences(earlier)[0], exercises, true, true)
  progress = moveLessonStage(progress, part)
  progress = markAnswer(progress, target, ['pilt'], exercises, true, true)
  const draft = { exerciseId: target.id, optionId: 'pildid', retry: true }
  const saved = { ...progress, choiceDraft: draft }
  const restored = readLessonProgress(fourthLesson, { getItem: () => JSON.stringify(saved) }, 'premium-user')
  assert.deepEqual(openLesson(fourthLesson, restored), restored)
  assert.equal(restored.activeAttempt.id, progress.activeAttempt.id)
  assert.equal(restored.attempt[earlier.id], 1)
  assert.deepEqual(restored.choiceDraft, draft)
  const queue = reviewQuestions(part, [target], restored)
  const mastered = continueRetry(checkRetry(restored, target, ['pildid']), part, queue)
  assert.equal(mastered.attempt[target.id], 0)
  assert.equal(mastered.mastered[target.id], 1)
  const scored = { ...mastered, attempt: Object.fromEntries(exercises.map(({ id }) => [id, 1])) }
  const result = nextPartId(fourthLesson.parts, 'ex15-possessive-translations', scored.attempt)
  const completed = completeLesson(moveLessonStage(scored, result), exercises, true)
  assert.ok(courseProgress(completed).completed)
  assert.deepEqual(completed.history[progress.activeAttempt.id].summary, { correct: 111, total: 111, percent: 100 })
  assert.equal(completeLesson(completed, exercises, true), completed)
})

test('vocabulary reuses catalog IDs and resolves ka only to a unique matching published entry', () => {
  assert.equal(lessonFourVocabulary.length, 28)
  assert.equal(new Set(lessonFourVocabulary.map(({ et }) => et)).size, 28)
  assert.equal(new Set(fourthLesson.autoStudyCatalogIds).size, 27)
  const ka = lessonFourVocabulary.find(({ et }) => et === 'ka')
  const existing = { catalogId: 'existing-id', estonian: 'ka' }
  assert.equal(findLessonCatalogWord(ka, []), undefined)
  assert.equal(findLessonCatalogWord(ka, [existing]), existing)
  assert.equal(findLessonCatalogWord(ka, [existing, { ...existing, catalogId: 'ambiguous' }]), undefined)
  assert.equal(findLessonCatalogWord(ka, [{ ...existing, personalId: 'private' }]), undefined)
})


test('the map opens all published lessons and reviews while access rules are paused', () => {
  for (const lesson of publishedLessons) {
    assert.equal(mapLessonAccess(true, Boolean(lesson.premium), false, false), 'available')
  }
  assert.equal(mapLessonAccess(false, false, true, true), 'unpublished')
})
