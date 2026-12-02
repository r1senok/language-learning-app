import type { Word } from '../types'
import type { IntroWord } from './engine'

export function findLessonCatalogWord(word: IntroWord, catalog: readonly Word[]) {
  if (word.catalogId) return catalog.find(({ catalogId }) => catalogId === word.catalogId)
  const matches = catalog.filter((entry) => entry.catalogId && !entry.personalId &&
    entry.estonian.normalize('NFC').trim() === word.et.normalize('NFC').trim())
  return matches.length === 1 ? matches[0] : undefined
}
