import assert from 'node:assert/strict'
import { test } from 'node:test'
import { learningPath, lessonAccess, nextLearningNode } from '../src/lessons/learningPath.ts'

const node = (number, overrides = {}) => ({
  number, title: `Урок ${number}`, access: 'available', completed: false, progress: 0, started: false, ...overrides,
})

test('any published free node is available immediately and only published Premium is gated', () => {
  const list = learningPath([node(1), node(2), node(2, { checkpointId: 'review' }),
    node(3, { access: lessonAccess(false, false, true) }),
    node(5, { access: lessonAccess(true, true, false) })])
  assert.deepEqual(list.map(({ access }) => access),
    ['available', 'available', 'available', 'unpublished', 'premium_locked'])
  assert.ok(list.every(({ status }) => status === 'not_started'))
  assert.equal(lessonAccess(true, true, true), 'available')
  assert.equal(lessonAccess(false, true, true), 'unpublished')
})

test('Continue picks the latest eligible attempt even on a completed lesson', () => {
  const first = node(1, { started: true, completed: true, activeAt: '2026-11-29T12:00:00.000Z' })
  const second = node(2, { started: true, activeAt: '2026-11-29T10:00:00.000Z' })
  const locked = node(5, { started: true, access: 'premium_locked', activeAt: '2026-11-29T13:00:00.000Z' })
  assert.equal(nextLearningNode([first, second, locked]), first)
  assert.equal(learningPath([first])[0].status, 'completed')
  assert.equal(learningPath([second])[0].status, 'in_progress')
})

test('Continue skips earlier omissions and optional checkpoints, with a choose-any fallback', () => {
  const list = [node(1), node(2, { completed: true }), node(2, { checkpointId: 'review' }),
    node(3, { access: 'unpublished' }), node(5)]
  assert.equal(nextLearningNode(list), list[4])
  assert.equal(nextLearningNode(list.slice(0, -1)), undefined)
  assert.equal(nextLearningNode([node(1), node(2)]).number, 1)
})
