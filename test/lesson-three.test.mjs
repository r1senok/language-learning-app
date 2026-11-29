import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerIsCorrect, emptyProgress, markAnswer } from '../src/lessons/engine.ts'
import { lessonAccess, nextLearningNode } from '../src/lessons/learningPath.ts'
import { openLesson, readLessonProgress } from '../src/lessons/lessonModel.ts'
import { checkRetry, continueRetry, reviewQuestions } from '../src/lessons/reviewQueue.ts'
import { thirdLesson, reviewThree } from '../src/lessons/tereLessonThree.ts'
import { languageTranslations, kasTranslations } from '../src/lessons/tereLessonThreePractice.ts'
import { lessonThreeVocabulary } from '../src/lessons/tereLessonThreeVocabulary.ts'

const assessed = (lesson) => lesson.parts.flatMap((part) => part.exercises ?? []).filter(({ kind }) => kind !== 'word_intro')

test('Lesson 3 retains 52 assessment items and 39 unique source vocabulary cards', () => {
  assert.equal(thirdLesson.parts.length, 13)
  assert.deepEqual(thirdLesson.parts.filter(({ kind }) => kind === 'practice').map(({ exercises }) => exercises.length),
    [10, 14, 12, 3, 12, 12, 12, 16])
  assert.equal(assessed(thirdLesson).length, 52)
  assert.equal(new Set(lessonThreeVocabulary.map(({ catalogId }) => catalogId)).size, 39)
  assert.deepEqual(thirdLesson.autoStudyCatalogIds, lessonThreeVocabulary.map(({ catalogId }) => catalogId))
  assert.equal(thirdLesson.parts[2].panels[1].dialogues.length, 8)
  assert.equal(thirdLesson.parts[3].panels[1].dialogues.length, 4)
  const intro = thirdLesson.parts[0].panels[0]
  assert.equal(intro.silent, true)
  assert.ok(intro.items.slice(0, 5).every(({ et }) => et.endsWith('keelt / keeles?')))
  assert.deepEqual(thirdLesson.deferredSources.flatMap(({ exercise }) => exercise ?? []), ['3', '4.2', '7', '8.2', '9', '10'])
})

test('Review 3 has 24 principal forms, 9 pronoun gaps, 12 conjugation gaps, and a reading part', () => {
  assert.deepEqual(reviewThree.parts.map((part) => part.exercises?.length ?? 0), [24, 9, 12, 0])
  assert.equal(assessed(reviewThree).length, 45)
  assert.equal(reviewThree.parts[3].panels.length, 3)
  assert.ok(assessed(reviewThree).every((exercise) => exercise.acceptedAnswers.length && exercise.source.page === 30))
})

test('written assessment accepts the book alternatives, rejects missing diacritics and retains first scores', () => {
  const question = languageTranslations[0]
  assert.equal(question.acceptedAnswers.length, 4)
  for (const answer of question.acceptedAnswers) assert.ok(answerIsCorrect(question, [answer.toUpperCase()]))
  assert.equal(answerIsCorrect(question, ['Ma natuke raagin eesti keelt.']), false)
  assert.ok(answerIsCorrect(kasTranslations[12], ['Me pole  üldse nõus!']))
  let progress = openLesson(thirdLesson, emptyProgress())
  progress = markAnswer(progress, question, ['Ma natuke raagin eesti keelt.'], [question], false, true)
  const queue = reviewQuestions('ex04', [question], progress)
  const draft = { exerciseId: question.id, optionId: question.acceptedAnswers[0], retry: true }
  const saved = { ...progress, choiceDraft: draft, studiedCatalogIds: thirdLesson.autoStudyCatalogIds }
  const loaded = readLessonProgress(thirdLesson, { getItem: () => JSON.stringify(saved) })
  assert.deepEqual(loaded.studiedCatalogIds, thirdLesson.autoStudyCatalogIds)
  assert.equal(loaded.activeAttempt.id, progress.activeAttempt.id)
  progress = continueRetry(checkRetry(loaded, question, [draft.optionId]), 'ex04', queue)
  assert.equal(progress.attempt[question.id], 0)
  assert.equal(progress.mastered[question.id], 1)
})

test('the required review gates only its designated lesson and becomes the recommended next node', () => {
  assert.equal(reviewThree.requiresCompletion, thirdLesson.id)
  assert.equal(reviewThree.requiredBeforeLesson, 4)
  assert.equal(lessonAccess(true, false, false, false), 'prerequisite_locked')
  assert.equal(lessonAccess(true, true, true, false), 'prerequisite_locked')
  assert.equal(lessonAccess(false, true, true, true), 'unpublished')
  assert.equal(lessonAccess(true, true, true, true), 'available')
  assert.equal(lessonAccess(true, true, false, true), 'premium_locked')
  const baseline = { title: 'fixture', completed: false, started: false, progress: 0 }
  const nodes = [
    { ...baseline, number: 2, access: 'available' },
    { ...baseline, number: 3, access: 'available', completed: true },
    { ...baseline, number: 3, access: 'available', checkpointId: reviewThree.id, requiredCheckpoint: true },
    { ...baseline, number: 4, access: 'prerequisite_locked' },
  ]
  assert.equal(nextLearningNode(nodes).checkpointId, reviewThree.id)
  assert.equal(nextLearningNode(nodes.map((node, index) => index === 2 ? { ...node, completed: true } :
    index === 3 ? { ...node, access: 'available' } : node)).number, 4)
})
