import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bestAttempt, completeLesson, completion, courseProgress, emptyProgress, markAnswer, moveLessonStage } from '../src/lessons/engine.ts'
import { lessonStorageKey, mergeCompletedAttempts, mergeLessonCloudResults, openLesson, readLessonProgress } from '../src/lessons/lessonModel.ts'
import { learningPath } from '../src/lessons/learningPath.ts'
import { firstLesson, publishedLessons } from '../src/lessons/readerContent.ts'

const step = firstLesson.parts[0].partId
const exercises = firstLesson.parts.flatMap((part) => part.exercises ?? []).filter((exercise) => exercise.kind !== 'word_intro')
const scores = (total, correct) => Object.fromEntries(exercises.slice(0, total).map(({ id }, index) => [id, Number(index < correct)]))
const start = (progress) => moveLessonStage(progress, step, true)
const finish = (progress, count, correct, cloud) => completeLesson({ ...progress, attempt: scores(count, correct) }, exercises, cloud)
const rows = (...attempts) => attempts.map((snapshot) => ({ attempt_id: snapshot.id, snapshot }))
const storage = (progress, userId) => ({ getItem: (key) => key === lessonStorageKey(firstLesson.id, userId) ? JSON.stringify(progress) : null })

for (const userId of [undefined, 'account-fixture']) {
  test(`separates 75%, 92% and 60% attempts for ${userId ?? 'guest'}`, () => {
    const first = finish(start(emptyProgress()), 12, 9, Boolean(userId))
    assert.equal(courseProgress(first).bestResult, 75)
    const replay = start(first)
    assert.notEqual(replay.activeAttempt.id, first.activeAttempt.id)
    assert.equal(courseProgress(replay).completed, true)
    assert.equal(courseProgress(replay).firstCompletedAt, first.firstCompletedAt)
    const reopened = openLesson(firstLesson, readLessonProgress(firstLesson, storage(replay, userId), userId))
    assert.equal(reopened.activeAttempt.id, replay.activeAttempt.id)
    assert.deepEqual(reopened.attempt, {})
    const improved = finish(reopened, 12, 11, Boolean(userId))
    assert.equal(improved.history[replay.activeAttempt.id].previousBest, 75)
    assert.equal(courseProgress(improved).bestResult, 92)
    const lower = finish(start(improved), 10, 6, Boolean(userId))
    assert.equal(lower.history[lower.activeAttempt.id].summary.percent, 60)
    assert.equal(courseProgress(lower).bestResult, 92)
    assert.equal(courseProgress(lower).bestResultAt, improved.history[replay.activeAttempt.id].completedAt)
    assert.equal(courseProgress(lower).completedAttempts, 3)
    assert.equal(bestAttempt(lower).summary.correct, 11)
    assert.equal(completeLesson(lower, exercises, Boolean(userId)), lower)
  })
}

test('legacy completion remains valid and stale cloud rows cannot fill an empty new attempt', () => {
  const old = { ...emptyProgress(), best: { [completion]: 92 } }
  assert.equal(openLesson(firstLesson, old), old)
  assert.equal(courseProgress(old).completedAttempts, 0)
  const replay = start(old)
  const remote = [{ exercise_id: completion, score: 75 }, { exercise_id: exercises[0].id, score: 1 }]
  assert.deepEqual(mergeLessonCloudResults(firstLesson, replay, remote).attempt, {})
  const newDevice = mergeLessonCloudResults(firstLesson, emptyProgress(), remote)
  assert.equal(courseProgress(newDevice).completed, true)
  assert.equal(courseProgress(newDevice).firstCompletedAt, undefined)

  const answered = markAnswer(replay, exercises[0], ['fixture-answer'], exercises, true)
  assert.deepEqual(answered.firstAnswers[exercises[0].id], ['fixture-answer'])
  assert.equal(mergeLessonCloudResults(firstLesson, answered, remote).attempt[exercises[0].id], 0)
})

test('cloud history deduplicates attempts and merges the best without replacing the local replay', () => {
  const first = finish(start(emptyProgress()), 12, 9, true)
  const remoteBest = finish(start(first), 12, 11, true)
  const replay = start(first)
  const restored = mergeCompletedAttempts(firstLesson, replay, rows(...Object.values(remoteBest.history)))
  assert.equal(restored.activeAttempt.id, replay.activeAttempt.id)
  assert.deepEqual(restored.attempt, {})
  assert.equal(courseProgress(restored).completedAttempts, 2)
  assert.equal(courseProgress(restored).bestResult, 92)
  assert.equal(courseProgress(restored).firstCompletedAt, first.firstCompletedAt)
  const secondDevice = mergeCompletedAttempts(firstLesson, emptyProgress(), rows(...Object.values(restored.history)))
  assert.equal(courseProgress(secondDevice).completed, true)
  assert.equal(courseProgress(secondDevice).completedAttempts, 2)
})

test('completed lessons and checkpoints keep every later published node accessible during replay', () => {
  const completed = { ...emptyProgress(), best: { [completion]: 0 } }
  const statuses = (...progress) => learningPath([...progress, emptyProgress()].map((state, index) => ({
    number: index + 1, title: publishedLessons[index]?.id ?? 'lesson-three-fixture', access: 'available',
    completed: courseProgress(state).completed, progress: 0, started: false,
  }))).map(({ status }) => status)
  assert.deepEqual(statuses(start(completed)), ['completed', 'not_started'])
  assert.deepEqual(statuses(start(completed), completed, start(completed)), ['completed', 'completed', 'completed', 'not_started'])
})
