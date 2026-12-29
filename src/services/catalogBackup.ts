import { isCatalogId, isWordId } from '../domain/wordId.ts'
import type { Word } from '../types'

type GlossaryEntry = {
  id: string
  lemma: string
  russian_glosses: string[]
  status: string
  after: { part_of_speech: string | null; grammatical_forms: Record<string, string | string[]> } | null
}

// Project only public study fields at build time. Keep review notes and unverified forms out of the bundle.
export function buildGlossary(entries: GlossaryEntry[]): Word[] {
  return entries.map(({ id, lemma, russian_glosses, status, after }) => ({
    id, catalogId: id, estonian: lemma, russian: russian_glosses.join(', '),
    progress: 0, category: 'Общение', emojis: [],
    ...(status === 'verified' && after?.part_of_speech && {
      partOfSpeech: after.part_of_speech, grammaticalForms: after.grammatical_forms,
    }),
  }))
}

const strings = (value: unknown) => Array.isArray(value) && value.every(item => typeof item === 'string')

export function readCatalogCache(read: () => string | null, backup: Word[]) {
  try {
    const cached: unknown = JSON.parse(read() ?? 'null')
    // An empty response is also an authoritative publication decision.
    if (Array.isArray(cached) && cached.every(word => word && isCatalogId(word.catalogId) &&
      isWordId(word.id) && !word.personalId && word.progress === 0 && typeof word.estonian === 'string' &&
      typeof word.russian === 'string' && strings(word.emojis) && typeof word.category === 'string' &&
      (!word.categories || strings(word.categories)) && (!word.forms || typeof word.forms === 'string') &&
      (!word.partOfSpeech || typeof word.partOfSpeech === 'string') &&
      (!word.grammaticalForms || Object.values(word.grammaticalForms).every(form => typeof form === 'string' || strings(form))))) {
      return cached as Word[]
    }
  } catch { /* Storage can be disabled or full. */ }
  return backup
}
