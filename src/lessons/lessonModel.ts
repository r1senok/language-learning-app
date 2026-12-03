import { completion, hasScore, identifyAttempt, mergeScores, loadLesson, moveLessonStage, resumeFromCloud } from './engine.ts'
import { wordOrderDistractors } from './wordOrderDistractors.ts'
import { masteredScores } from './reviewQueue.ts'
import type { Exercise, LessonProgress, Scores } from './engine.ts'
import type { ReferenceContent, TheoryPanel } from './readerContent.ts'

type PartContent = {
  partId: string
  title: string
  examples?: string[]
} & (
  | { kind: 'theory'; templateType: 'phrases' | 'theory'; panels: TheoryPanel[]
    presentation?: { introLabel?: string; tone?: 'theory' } }
  | { kind: 'practice'; templateType: 'word_intro' | 'multiple_choice' | 'matching_pairs' | 'fill_blank' | 'word_order' | 'free_text_translation'
    exercises: Exercise[]; legacyExercises?: Exercise[] }
)

export type LessonPart = PartContent & { order: number; source: { bookId: string; lessonId: string; page: string } }

export type LessonDefinition = {
  id: string
  number: number
  premium?: boolean
  phrasePronunciation?: 'device'
  autoStudyCatalogIds?: string[]
  requiresCompletion?: string
  enforcePrerequisite?: boolean
  requiredBeforeLesson?: number
  checkpointTitle?: string
  checkpointSubtitle?: string
  repeatErrors?: boolean
  deferredSources?: readonly { page: number; exercise?: string; medium: string; resource?: number; reason?: 'requires_missing_image' }[]
  parts: readonly LessonPart[]
  references?: ReferenceContent[]
  legacyExerciseIds?: readonly string[]
  restoreProgress?: (progress: LessonProgress) => LessonProgress
}

function withWordOrderDistractors(exercises: Exercise[]) {
  return exercises.map((exercise) => {
    if (exercise.kind !== 'word_order' || exercise.distractors) return exercise
    const distractors = wordOrderDistractors[exercise.id]
    return distractors ? { ...exercise, distractors } : exercise
  })
}

export function defineLesson({ bookId, parts, ...lesson }: Omit<LessonDefinition, 'parts'> & {
  bookId: string; parts: readonly (PartContent & { page: string })[]
}): LessonDefinition {
  return {
    repeatErrors: true,
    ...lesson,
    parts: parts.map(({ page, ...part }, index) => ({
      ...part,
      ...(part.kind === 'practice' && {
        exercises: withWordOrderDistractors(part.exercises),
        ...(part.legacyExercises && { legacyExercises: withWordOrderDistractors(part.legacyExercises) }),
      }),
      order: index + 1, source: { bookId, lessonId: lesson.id, page },
    })),
  }
}

export function partExercises(part: LessonPart, attempt: Scores) {
  if (part.kind !== 'practice') return []
  const legacy = part.legacyExercises
  return legacy?.length && legacy.every(({ id }) => hasScore(attempt, id)) &&
    !part.exercises.some(({ id }) => hasScore(attempt, id)) ? legacy : part.exercises
}

export function firstIncompletePart(parts: readonly LessonPart[], attempt: Scores) {
  return parts.find((part) => partExercises(part, attempt).some(({ id }) => !hasScore(attempt, id)))
}

export function adjacentPart(parts: readonly LessonPart[], partId: string, direction: -1 | 1) {
  if (partId === '@result') return direction === -1 ? parts.at(-1) : undefined
  const index = parts.findIndex((part) => part.partId === partId)
  return index < 0 ? undefined : parts[index + direction]
}

export function nextPartId(parts: readonly LessonPart[], partId: string, attempt: Scores) {
  return (adjacentPart(parts, partId, 1) ?? firstIncompletePart(parts, attempt))?.partId ?? '@result'
}

export function openLesson(lesson: LessonDefinition, progress: LessonProgress) {
  if (progress.stepId === '@result') return progress
  if (lesson.parts.some(({ partId }) => partId === progress.stepId)) return identifyAttempt(progress)
  if (hasScore(progress.best, completion)) return progress
  const draftPart = lesson.parts.find((part) =>
    partExercises(part, progress.attempt).some(({ id }) => id === progress.choiceDraft?.exerciseId))
  if (draftPart) return identifyAttempt({ ...progress, stepId: draftPart.partId })
  const incomplete = Object.keys(progress.attempt).length ? firstIncompletePart(lesson.parts, lesson.repeatErrors ? masteredScores(progress) : progress.attempt) : lesson.parts[0]
  return identifyAttempt(moveLessonStage(progress, (incomplete ?? lesson.parts[0]).partId))
}

export function lessonExerciseIds(lesson: LessonDefinition) {
  return [...new Set([
    ...lesson.parts.flatMap((part) => part.kind === 'practice'
      ? [...part.exercises, ...part.legacyExercises ?? []].map(({ id }) => id) : []),
    ...lesson.legacyExerciseIds ?? [],
  ])]
}

export function lessonStorageKey(lessonId: string, userId?: string) {
  return `takku-lessons-v1:${userId ?? 'guest'}:${lessonId}`
}

export function readLessonProgress(lesson: LessonDefinition, storage: Pick<Storage, 'getItem'>, userId?: string) {
  const progress = loadLesson(lessonStorageKey(lesson.id, userId), lessonExerciseIds(lesson), storage)
  return lesson.restoreProgress?.(progress) ?? progress
}

export function mergeLessonCloudResults(lesson: LessonDefinition, progress: LessonProgress,
  rows: readonly { exercise_id: string; score: number }[]) {
  const ids = new Set([...lessonExerciseIds(lesson), completion])
  const remote = Object.fromEntries(rows.filter(({ exercise_id }) => ids.has(exercise_id))
    .map(({ exercise_id, score }) => [exercise_id, score]))
  const merged = resumeFromCloud(progress, remote)
  return lesson.restoreProgress?.(merged) ?? merged
}

export function mergeCompletedAttempts(lesson: LessonDefinition, progress: LessonProgress,
  incoming: readonly { attempt_id: string; snapshot: unknown }[]) {
  if (!incoming.length) return progress
  const parsed = loadLesson('', lessonExerciseIds(lesson), {
    getItem: () => JSON.stringify({ history: Object.fromEntries(incoming.map(({ attempt_id, snapshot }) => [attempt_id, snapshot])) }),
  })
  const history = { ...parsed.history, ...progress.history }
  const records = Object.values(history)
  if (!records.length) return progress
  const firstCompletedAt = [progress.firstCompletedAt, ...records.filter((record) => record.firstCompletion).map((record) => record.completedAt)]
    .filter((value): value is string => Boolean(value)).sort()[0]
  const best = mergeScores(progress.best, { [completion]: Math.max(...records.map(({ summary }) => summary.percent)) })
  return { ...progress, history, firstCompletedAt, best }
}
