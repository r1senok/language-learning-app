import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerIsCorrect, emptyProgress, markAnswer } from '../src/lessons/engine.ts'
import { wordOrderBank, wordTokenLabel } from '../src/lessons/wordBank.ts'
import { lessonAccess, nextLearningNode } from '../src/lessons/learningPath.ts'
import { openLesson, readLessonProgress } from '../src/lessons/lessonModel.ts'
import { checkRetry, continueRetry, reviewQuestions } from '../src/lessons/reviewQueue.ts'
import { thirdLesson, reviewThree } from '../src/lessons/tereLessonThree.ts'
import { languageTranslations, kasTranslations } from '../src/lessons/tereLessonThreePractice.ts'
import { lessonThreeVocabulary } from '../src/lessons/tereLessonThreeVocabulary.ts'

const assessed = (lesson) => lesson.parts.flatMap((part) => part.exercises ?? []).filter(({ kind }) => kind !== 'word_intro')

test('Lesson 3 retains 52 assessment items and 39 unique source vocabulary cards', () => {
  assert.equal(thirdLesson.parts.length, 12)
  assert.deepEqual(thirdLesson.parts.filter(({ kind }) => kind === 'practice').map(({ exercises }) => exercises.length),
    [10, 14, 12, 3, 12, 12, 12, 16])
  assert.equal(assessed(thirdLesson).length, 52)
  assert.equal(new Set(lessonThreeVocabulary.map(({ catalogId }) => catalogId)).size, 39)
  assert.deepEqual(thirdLesson.autoStudyCatalogIds, lessonThreeVocabulary.map(({ catalogId }) => catalogId))
  assert.equal(thirdLesson.parts[2].panels[1].dialogues.length, 8)
  assert.equal(thirdLesson.parts[3].partId, 'dialogue-vocabulary')
  const intro = thirdLesson.parts[0].panels[0]
  assert.ok(intro.items.slice(0, 5).every(({ et }) => et.endsWith('keelt / keeles?')))
  assert.deepEqual(thirdLesson.deferredSources.flatMap(({ exercise }) => exercise ?? []), ['2', '3', '4.2', '7', '8.2', '9', '10'])
})

test('Review 3 has 24 principal forms, 9 pronoun gaps, 12 conjugation gaps, and a reading part', () => {
  assert.deepEqual(reviewThree.parts.map((part) => part.exercises?.length ?? 0), [24, 9, 12, 0])
  assert.equal(assessed(reviewThree).length, 45)
  assert.equal(reviewThree.parts[3].panels.length, 3)
  assert.ok(assessed(reviewThree).every((exercise) => exercise.acceptedAnswers.length && exercise.source.page === 30))
})

test('all 28 translation prompts accept their authored token orders with stable IDs', () => {
  for (const [questions, prefix] of [[languageTranslations, 'l3-ex4'], [kasTranslations, 'l3-ex8']]) {
    for (const [index, question] of questions.entries()) {
      assert.equal(question.kind, 'word_order')
      assert.equal(question.id, `${prefix}-q${index + 1}`)
      for (const answer of [question.order, ...question.alternativeOrders]) {
        assert.equal(new Set(answer).size, answer.length)
        assert.ok(answerIsCorrect(question, answer))
      }
      assert.equal(answerIsCorrect(question, [...question.order].reverse()), false)
    }
  }
  const first = languageTranslations[0]
  const tokens = new Map(first.options.map(({ id, text }) => [text, id]))
  assert.ok(answerIsCorrect(first, ['Ma', 'räägin', 'natuke', 'eesti', 'keelt.'].map((word) => tokens.get(word))))
  assert.ok(answerIsCorrect(reviewThree.parts[0].exercises[0], [' OSKAMA! ']))
})

test('removing the old dialogue step preserves progress and resumes at vocabulary', () => {
  const question = languageTranslations[0]
  const saved = { ...emptyProgress(), stepId: 'ex02-complete-dialogues',
    attempt: { [question.id]: 1 }, best: { [question.id]: 1 } }
  const loaded = readLessonProgress(thirdLesson, { getItem: () => JSON.stringify(saved) })
  assert.equal(openLesson(thirdLesson, loaded).stepId, 'dialogue-vocabulary')
  assert.deepEqual(loaded.attempt, saved.attempt)
  assert.deepEqual(loaded.best, saved.best)
})

test('old translation drafts migrate to tokens and retry mastery preserves the first score', () => {
  const question = languageTranslations[0]
  const stage = 'ex04-1-language-translations'
  let progress = openLesson(thirdLesson, { ...emptyProgress(), stepId: stage })
  progress = markAnswer(progress, question, [...question.order].reverse(), [question], false, true)
  const queue = reviewQuestions(stage, [question], progress)
  const draft = { exerciseId: question.id, optionId: 'Ma natuke räägin eesti keeles!', retry: true }
  const saved = { ...progress, choiceDraft: draft, stageDrafts: { [stage]: draft }, studiedCatalogIds: thirdLesson.autoStudyCatalogIds }
  const loaded = readLessonProgress(thirdLesson, { getItem: () => JSON.stringify(saved) })
  assert.deepEqual(loaded.studiedCatalogIds, thirdLesson.autoStudyCatalogIds)
  assert.equal(loaded.activeAttempt.id, progress.activeAttempt.id)
  assert.equal(loaded.choiceDraft.optionId, '')
  assert.ok(answerIsCorrect(question, loaded.choiceDraft.order))
  assert.deepEqual(loaded.stageDrafts[stage], loaded.choiceDraft)
  progress = continueRetry(checkRetry(loaded, question, loaded.choiceDraft.order), stage, queue)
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

test('the secretary question uses five Estonian cards and keeps the original display punctuation', () => {
  const exercise = languageTranslations.find(({ id }) => id === 'l3-ex4-q11')
  assert.equal(exercise.prompt, 'Как по-эстонски «секретарь»?')
  const bank = wordOrderBank(exercise, [])
  assert.deepEqual(bank.map(({ text }) => wordTokenLabel(text)).sort(), ['eesti', 'keeles', 'kuidas', 'on', 'sekretär'])
  assert.equal(exercise.order.map((id) => exercise.options.find((entry) => entry.id === id).text).join(' '),
    'Kuidas on eesti keeles „sekretär“?')
  assert.ok(answerIsCorrect(exercise, exercise.order))
})
