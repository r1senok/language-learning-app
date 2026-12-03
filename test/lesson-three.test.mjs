import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerIsCorrect, completeLesson, completion, courseProgress, emptyProgress, markAnswer } from '../src/lessons/engine.ts'
import { wordOrderBank, wordTokenLabel } from '../src/lessons/wordBank.ts'
import { lessonAccess, nextLearningNode } from '../src/lessons/learningPath.ts'
import { mergeLessonCloudResults, nextPartId, openLesson, readLessonProgress } from '../src/lessons/lessonModel.ts'
import { checkRetry, continueRetry, reviewQuestions } from '../src/lessons/reviewQueue.ts'
import { thirdLesson, reviewThree } from '../src/lessons/tereLessonThree.ts'
import { languageTranslations, kasTranslations } from '../src/lessons/tereLessonThreePractice.ts'
import { lessonThreeVocabulary } from '../src/lessons/tereLessonThreeVocabulary.ts'

const assessed = (lesson) => lesson.parts.flatMap((part) => part.exercises ?? []).filter(({ kind }) => kind !== 'word_intro')

test('Lesson 3 retains 40 assessment items and 39 unique source vocabulary cards', () => {
  assert.equal(thirdLesson.parts.length, 11)
  assert.deepEqual(thirdLesson.parts.filter(({ kind }) => kind === 'practice').map(({ exercises }) => exercises.length),
    [10, 14, 12, 3, 12, 12, 16])
  assert.equal(assessed(thirdLesson).length, 40)
  assert.equal(new Set(lessonThreeVocabulary.map(({ catalogId }) => catalogId)).size, 39)
  assert.deepEqual(thirdLesson.autoStudyCatalogIds, lessonThreeVocabulary.map(({ catalogId }) => catalogId))
  assert.equal(thirdLesson.parts[2].panels[1].dialogues.length, 8)
  assert.equal(thirdLesson.parts[3].partId, 'dialogue-vocabulary')
  const intro = thirdLesson.parts[0].panels[0]
  assert.ok(intro.items.slice(0, 5).every(({ et }) => et.endsWith('keelt / keeles?')))
  assert.deepEqual(thirdLesson.deferredSources.flatMap(({ exercise }) => exercise ?? []), ['2', '3', '4.2', '6', '7', '8.2', '9', '10'])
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

test('the secretary question uses Estonian cards and keeps the original display punctuation', () => {
  const exercise = assessed(thirdLesson).find(({ id }) => id === 'l3-ex4-q11')
  assert.equal(exercise.prompt, 'Как по-эстонски «секретарь»?')
  const bank = wordOrderBank(exercise, [])
  assert.deepEqual(bank.map(({ text }) => wordTokenLabel(text)).sort(), ['eesti', 'keeles', 'kuidas', 'on', 'õpetaja', 'inimene', 'sekretär', 'vene'].sort())
  assert.equal(exercise.order.map((id) => exercise.options.find((entry) => entry.id === id).text).join(' '),
    'Kuidas on eesti keeles „sekretär“?')
  assert.ok(answerIsCorrect(exercise, exercise.order))
})


test('the retired image stage advances to KAS and retains the remaining progress', () => {
  const removed = 'l3-ex6-picture-1'
  const kept = 'l3-ex5-q1'
  const kasDraft = { exerciseId: kasTranslations[0].id, optionId: '', order: kasTranslations[0].order.slice(0, 1) }
  const saved = { ...emptyProgress(), stepId: 'ex06-picture-questions',
    choiceDraft: { exerciseId: removed, optionId: 'Kes see on?' },
    stageDrafts: { 'ex08-1-kas-translations': kasDraft },
    attempt: { [removed]: 0, [kept]: 1 }, pending: { [removed]: 0, [kept]: 1 } }
  const loaded = readLessonProgress(thirdLesson, { getItem: () => JSON.stringify(saved) })
  assert.equal(openLesson(thirdLesson, loaded).stepId, 'kas-theory')
  assert.equal(loaded.choiceDraft, undefined)
  assert.deepEqual(loaded.stageDrafts['ex08-1-kas-translations'], kasDraft)
  assert.deepEqual(loaded.attempt, { [kept]: 1 })
  assert.deepEqual(loaded.pending, { [kept]: 1 })
  assert.equal(nextPartId(thirdLesson.parts, 'ex05-kes-mis', loaded.attempt), 'kas-theory')
  assert.deepEqual(thirdLesson.parts.map(({ order }) => order), Array.from({ length: 11 }, (_, i) => i + 1))
  assert.equal(thirdLesson.deferredSources.find(({ page, exercise }) => page === 29 && exercise === '6').reason,
    'requires_missing_image')

  const synced = mergeLessonCloudResults(thirdLesson, loaded, [
    { exercise_id: removed, score: 1 }, { exercise_id: completion, score: 85 },
  ])
  assert.equal(synced.best[removed], undefined)
  assert.equal(courseProgress(synced).bestResult, 85)
  assert.equal(courseProgress(synced).completed, true)
})

test('Lesson 3 finishes with 40 current questions and preserves older completion summaries', () => {
  const exercises = thirdLesson.parts.flatMap((part) => part.exercises ?? [])
  const attempt = Object.fromEntries(exercises.map(({ id }) => [id, 1]))
  const active = openLesson(thirdLesson, { ...emptyProgress(), stepId: 'kas-theory', attempt })
  assert.equal(nextPartId(thirdLesson.parts, 'ex08-1-kas-translations', attempt), '@result')
  const complete = completeLesson(active, exercises, false, 'ex08-1-kas-translations')
  assert.deepEqual(complete.history[active.activeAttempt.id].summary, { correct: 40, total: 40, percent: 100 })
  assert.ok(courseProgress(complete).completed)

  const older = { ...complete, stepId: '@result', best: { [completion]: 85 }, history: {
    [active.activeAttempt.id]: { ...complete.history[active.activeAttempt.id],
      summary: { correct: 44, total: 52, percent: 85 } },
  } }
  const restored = readLessonProgress(thirdLesson, { getItem: () => JSON.stringify(older) })
  assert.equal(openLesson(thirdLesson, restored).stepId, '@result')
  assert.deepEqual(restored.history[active.activeAttempt.id].summary, { correct: 44, total: 52, percent: 85 })
  assert.ok(courseProgress(restored).completed)
})
