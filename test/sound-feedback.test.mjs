import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSoundFeedback, soundEffectsKey } from '../src/domain/soundFeedback.ts'

function fixture(preference = null) {
  const events = []
  const errors = []
  const storage = new Map([[soundEffectsKey, preference]])
  let visible = true
  let contexts = 0
  const context = {
    state: 'running',
    currentTime: 5,
    createOscillator() {
      return {
        frequency: {},
        connect() {},
        start(time) { events.push(['start', this.frequency.value, time]) },
        stop(time) { events.push(['stop', this.frequency.value, time]) },
      }
    },
    createGain: () => ({
      gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect() {},
    }),
  }
  const makeService = () => createSoundFeedback({
    createContext: () => { contexts++; return context },
    onError: (event, error) => errors.push([event, error]),
    visible: () => visible,
    storage: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) },
  })
  return {
    service: makeService(), makeService, context, events, errors,
    contexts: () => contexts,
    hide: () => { visible = false },
  }
}

test('synthesizes distinct short cues and cancels previous notes before a new cue', () => {
  const { service, events, contexts } = fixture()
  assert.equal(contexts(), 0)
  for (const [event, frequencies, duration] of [
    ['correct', [523.25, 659.25], 0.32],
    ['incorrect', [392, 329.63], 0.35],
    ['lessonComplete', [523.25, 659.25, 783.99, 1046.5], 0.99],
  ]) {
    const from = events.length
    service.play(event)
    const cue = events.slice(from)
    assert.deepEqual(cue.filter(([type]) => type === 'start').map(([, frequency]) => frequency), frequencies)
    assert.ok(Math.abs(cue.at(-1)[2] - 5 - duration) < 1e-8)
    if (from) assert.deepEqual(cue.slice(0, 2).map(([type, , time]) => [type, time]),
      [['stop', undefined], ['stop', undefined]])
  }
  assert.equal(contexts(), 1)
})

test('a disabled preference persists and never initializes audio', () => {
  const { service, makeService, contexts, events } = fixture()
  assert.equal(service.isEnabled(), true)
  service.setEnabled(false)
  const restored = makeService()
  assert.equal(restored.isEnabled(), false)
  restored.play('correct')
  service.play('lessonComplete')
  assert.equal(contexts(), 0)
  assert.deepEqual(events, [])
  restored.setEnabled(true)
  restored.play('correct')
  assert.equal(contexts(), 1)
})

test('an interrupted context resumes during play and stale gestures stay silent', async () => {
  const { service, context, events } = fixture()
  context.state = 'interrupted'
  const resumptions = []
  context.resume = () => new Promise((resolve) => resumptions.push(resolve))
  service.play('incorrect')
  service.play('correct')
  assert.equal(resumptions.length, 2)
  context.state = 'running'
  resumptions.forEach((resolve) => resolve())
  await Promise.resolve()
  assert.deepEqual(events.filter(([type]) => type === 'start').map(([, frequency]) => frequency), [523.25, 659.25])
})

test('hiding the page or disabling sounds suppresses a pending cue', async () => {
  for (const cancel of [(test) => test.hide(), (test) => test.service.setEnabled(false)]) {
    const test = fixture()
    const { service, context, events } = test
    context.state = 'suspended'
    let resume
    context.resume = () => new Promise((resolve) => { resume = resolve })
    service.play('correct')
    cancel(test)
    context.state = 'running'
    resume()
    await Promise.resolve()
    service.play('lessonComplete')
    assert.deepEqual(events, [])
  }
})

test('a rejected browser resumption is silent and a later gesture can play', async () => {
  const { service, context, events, errors } = fixture()
  context.state = 'suspended'
  const blocked = new Error('Browser blocked audio')
  context.resume = () => Promise.reject(blocked)
  service.play('incorrect')
  await Promise.resolve()
  await Promise.resolve()
  assert.deepEqual(events, [])
  assert.deepEqual(errors, [['incorrect', blocked]])
  context.state = 'running'
  service.play('correct')
  assert.equal(events.filter(([type]) => type === 'start').length, 2)
})


test('local storage failure leaves the default enabled and toggling still works in memory', () => {
  let initialized = 0
  const service = createSoundFeedback({
    createContext: () => { initialized++; return undefined },
    visible: () => true,
    storage: {
      getItem() { throw new Error('Storage blocked') },
      setItem() { throw new Error('Storage blocked') },
    },
  })
  assert.equal(service.isEnabled(), true)
  service.setEnabled(false)
  service.play('correct')
  assert.equal(initialized, 0)
  service.setEnabled(true)
  service.play('correct')
  assert.equal(initialized, 1)
})
