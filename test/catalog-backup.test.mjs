import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildGlossary, readCatalogCache } from '../src/services/catalogBackup.ts'
import { publishedLessons } from '../src/lessons/readerContent.ts'
import { mergePublishedCatalog } from '../src/services/publishedCatalog.ts'
import rows from '../supabase/grammar/review/working-647.json' with { type: 'json' }

const backup = buildGlossary(rows)
test('local glossary can support all course words with catalog IDs without exposing editorial data', () => {
  const ids = new Set(backup.map(word => word.catalogId))
  assert.equal(ids.size, 647)
  for (const lesson of publishedLessons) for (const part of lesson.parts) {
    for (const exercise of part.exercises ?? []) if (exercise.word?.catalogId) assert.ok(ids.has(exercise.word.catalogId))
  }
  for (const [i, word] of backup.entries()) {
    assert.ok(word.estonian && word.russian)
    assert.ok(!('notes' in word))
    if (rows[i].status !== 'verified') assert.equal(word.grammaticalForms, undefined)
  }
})
test('prefer the last publication including empty catalogs, and tolerate unavailable or corrupt storage', () => {
  for (const raw of [null, '{}', '[1]', '{', '[{"progress":3}]']) assert.equal(readCatalogCache(() => raw, backup), backup)
  assert.equal(readCatalogCache(() => { throw Error() }, backup), backup)
  assert.deepEqual(readCatalogCache(() => '[]', backup), [])
  assert.deepEqual(readCatalogCache(() => JSON.stringify(backup), []), backup)
})
test('a guest word studied offline retains its stage and queue on resolving a legacy ID', () => {
  const word = { ...backup[0], progress: 2 }
  const guest = { words: [word], queue: [word.id] }
  const updated = mergePublishedCatalog(guest, [{ ...backup[0], id: 8 }])
  assert.deepEqual(updated.queue, [8])
  assert.equal(updated.words.length, 1)
  assert.equal(updated.words[0].progress, 2)
})
