import { wordOrderSequences, wordTokenLabel } from './wordBank.ts'

export type Option = { id: string; text: string }
type BookQuestion = {
  lessonId: string; number: number; question: number; total: number; page: number
  heading: string; language: 'ru' | 'et'
  bookId?: string; mode?: 'translate' | 'match' | 'gap' | 'order'; answerSource?: 'vastused-215'
}
type Question = { source?: { page: number; exercise?: number; subsection?: number; item?: number; key?: number }; id: string; prompt: string; explanation: string; exampleAudio?: string; scene?: { icon: string; label: string } }
export type IntroWord = { catalogId?: string; et: string; ru: string; forms?: string; note?: string; numericValue?: number }
export type WordIntro = Question & { kind: 'word_intro'; word: IntroWord }
export type MultipleChoice = Question & {
  kind: 'multiple_choice'; options: Option[]; correct: string; accepted?: string[]; book?: BookQuestion
  instruction?: string; promptLanguage?: 'et' | 'ru'; optionLanguage?: 'et' | 'ru'
  presentation?: { kind: 'text' } | { kind: 'speech'; characterSrc?: string; silent?: boolean }
  showCorrectAnswer?: boolean; optionLimit?: number
}
export type FillBlank = Question & { kind: 'fill_blank'; options: Option[]; correct: string; sentence?: { before: string; after: string }; context?: string }
export type WordOrderExercise = Question & { kind: 'word_order'; options: Option[]; order: string[]; alternativeOrders?: string[][]; distractors?: readonly [string, string, string]; context?: string; instruction?: string; promptLanguage?: 'et' | 'ru'; silent?: boolean; book?: BookQuestion }
export type FreeTextTranslation = Question & { kind: 'free_text_translation'; acceptedAnswers: string[]; context?: string; gap?: boolean }
export type Exercise = FreeTextTranslation | WordIntro | MultipleChoice | FillBlank | WordOrderExercise | (Question & (
  | { kind: 'matching_pairs'; matchingMode?: 'submit'; instruction?: string; columnLabels?: { left: string; right: string }; book?: BookQuestion; pairs: { id: string; left: string; right: string }[] }
))

export type BookChoice = Extract<Exercise, { kind: 'multiple_choice' }> & { book: BookQuestion }
export type BookOrder = Extract<Exercise, { kind: 'word_order' }> & { book: BookQuestion }
export type BookExercise = BookChoice | BookOrder
export const isBookChoice = (exercise?: Exercise): exercise is BookExercise =>
  (exercise?.kind === 'multiple_choice' || exercise?.kind === 'word_order') && exercise.book !== undefined

export function wordOrderReady(exercise: WordOrderExercise, count: number, bank?: Option[]) {
  const available = bank && new Set(bank.map(({ id }) => id))
  return wordOrderSequences(exercise).some((order) => order.length === count &&
    (!available || order.every((id) => available.has(id))))
}

export function normalizeTranslation(text: string) {
  return text.normalize('NFC').trim().replace(/[.!?]+$/u, '').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('et')
}

export function answerIsCorrect(exercise: Exercise, selected: string[]) {
  if (exercise.kind === 'free_text_translation') {
    const answer = normalizeTranslation(selected[0] ?? '')
    return selected.length === 1 && Boolean(answer) &&
      exercise.acceptedAnswers.some((accepted) => normalizeTranslation(accepted) === answer)
  }
  if (exercise.kind === 'word_intro') return false
  if (exercise.kind === 'matching_pairs') {
    return selected.length === exercise.pairs.length &&
      exercise.pairs.every(({ id }, index) => selected[index] === id)
  }
  if (exercise.kind === 'word_order') {
    const options = new Map(exercise.options.map(({ id, text }) => [id, wordTokenLabel(text)]))
    return new Set(selected).size === selected.length && wordOrderSequences(exercise).some((order) =>
      order.length === selected.length && order.every((id, index) => Boolean(options.get(selected[index])) && options.get(selected[index]) === options.get(id)))
  }
  return selected.length === 1 && (exercise.kind === 'multiple_choice' ? (exercise.accepted ?? [exercise.correct]).includes(selected[0]) : selected[0] === exercise.correct)
}

export const completion = '@completed'
export type Scores = Record<string, number>
export const hasScore = (scores: Scores, id: string) => Object.prototype.hasOwnProperty.call(scores, id)
export type WordDecision = 'known' | 'learn'
type ChoiceDraft = { exerciseId: string; optionId: string; order?: string[]; reviewScore?: number; retry?: boolean; matchingMiss?: boolean }
type AttemptIdentity = { id: string; startedAt: string; lastActiveAt?: string; previousBest?: number }
export type CompletedAttempt = AttemptIdentity & {
  completedAt: string; firstCompletion?: boolean; summary: { correct: number; total: number; percent: number }
  scores: Scores; answers: Record<string, string[]>; partId?: string
}
export type LessonProgress = { best: Scores; attempt: Scores; pending: Scores; partsVersion?: 1; attemptSeed?: string; stepId?: string; choiceDraft?: ChoiceDraft; stageDrafts?: Record<string, ChoiceDraft>; wordDecisions?: Record<string, WordDecision>; reviewQueues?: Record<string, string[]>; mastered?: Scores; activeAttempt?: AttemptIdentity; firstAnswers?: Record<string, string[]>; history?: Record<string, CompletedAttempt>; firstCompletedAt?: string; studiedCatalogIds?: string[] }
export const emptyProgress = (): LessonProgress => ({ best: {}, attempt: {}, pending: {} })

export function nextExercise(exercises: Exercise[], answers: Scores) {
  return exercises.find((exercise) => !hasScore(answers, exercise.id))
}

export function markAnswer(progress: LessonProgress, exercise: Exercise, answer: string[], exercises: Exercise[], cloud: boolean, deferCompletion = false) {
  if (exercise.kind === 'word_intro') return progress
  if (hasScore(progress.attempt, exercise.id)) return progress
  const next = progress.activeAttempt ? { ...progress, firstAnswers: { ...progress.firstAnswers, [exercise.id]: answer } } : progress
  return recordCompletion(next, exercise, Number(answerIsCorrect(exercise, answer)), exercises, cloud, deferCompletion)
}

// Keep the existing completion marker for saved checkpoints. Word introductions are excluded from lesson accuracy.
export function markWordDecision(progress: LessonProgress, exercise: WordIntro, decision: WordDecision,
  exercises: Exercise[], cloud: boolean) {
  if (hasScore(progress.attempt, exercise.id) || progress.wordDecisions?.[exercise.id]) return progress
  const next = { ...progress, wordDecisions: { ...progress.wordDecisions, [exercise.id]: decision } }
  return decision === 'known' ? recordCompletion(next, exercise, 1, exercises, cloud) : next
}

export function finishWordIntro(progress: LessonProgress, exercise: WordIntro, exercises: Exercise[], cloud: boolean) {
  return progress.wordDecisions?.[exercise.id] === 'learn'
    ? recordCompletion(progress, exercise, 1, exercises, cloud) : progress
}

function recordCompletion(progress: LessonProgress, exercise: Exercise, score: number, exercises: Exercise[], cloud: boolean, deferCompletion = false) {
  if (hasScore(progress.attempt, exercise.id)) return progress
  const attempt = { ...progress.attempt, [exercise.id]: score }
  const entries: Scores = { [exercise.id]: score }
  if (!progress.activeAttempt && !deferCompletion && !nextExercise(exercises, attempt)) {
    entries[completion] = lessonResult(exercises, { ...progress, attempt }).percent
  }
  const best = mergeScores(progress.best, entries)
  const pending = cloud ? mergeScores(progress.pending, entries) : progress.pending
  return { ...progress, best, attempt, pending }
}

export function completeLesson(progress: LessonProgress, exercises: Exercise[], cloud: boolean, partId?: string) {
  const { correct, total, percent } = lessonResult(exercises, progress)
  const active = progress.activeAttempt
  if (active && progress.history?.[active.id]) return progress
  const entries = { [completion]: percent }
  const completedAt = new Date().toISOString()
  const history = active ? { ...progress.history, [active.id]: {
    ...active, previousBest: progress.best[completion], completedAt, firstCompletion: !hasScore(progress.best, completion), scores: progress.attempt, answers: progress.firstAnswers ?? {},
    partId, summary: { correct, total, percent },
  } } : progress.history
  return { ...progress, best: mergeScores(progress.best, entries), history,
    firstCompletedAt: progress.firstCompletedAt ?? (hasScore(progress.best, completion) ? undefined : completedAt),
    pending: cloud ? mergeScores(progress.pending, entries) : progress.pending }
}

export function identifyAttempt(progress: LessonProgress): LessonProgress {
  if (progress.activeAttempt) return progress
  return { ...progress, activeAttempt: { id: crypto.randomUUID(), startedAt: new Date().toISOString(),
    previousBest: progress.best[completion] } }
}

export function courseProgress(progress: LessonProgress) {
  return { completed: hasScore(progress.best, completion), bestResult: progress.best[completion],
    firstCompletedAt: progress.firstCompletedAt,
    bestResultAt: Object.values(progress.history ?? {}).filter(({ summary, previousBest }) =>
      summary.percent === progress.best[completion] && (previousBest === undefined || summary.percent > previousBest))
      .map(({ completedAt }) => completedAt).sort()[0],
    completedAttempts: Object.keys(progress.history ?? {}).length }
}

export function bestAttempt(progress: LessonProgress) {
  return Object.values(progress.history ?? {}).find(({ summary }) => summary.percent === progress.best[completion])
}

export function mergeScores(existing: Scores, incoming: Scores): Scores {
  const merged = { ...existing }
  for (const [id, score] of Object.entries(incoming)) {
    merged[id] = Math.max(existing[id] ?? 0, score)
  }
  return merged
}

export function resumeFromCloud(progress: LessonProgress, remote: Scores) {
  // Explicit local replays stay independent of answers from earlier runs on another device.
  const best = mergeScores(progress.best, remote)
  const attempt = progress.activeAttempt || progress.stepId || progress.choiceDraft || hasScore(progress.best, completion) || Object.keys(progress.attempt).length > 0
    ? progress.attempt
    : mergeScores(progress.attempt, Object.fromEntries(Object.entries(remote).filter(([id]) => id !== completion)))
  return { ...progress, best, attempt }
}

export function moveLessonStage(progress: LessonProgress, stepId: string, replay = false): LessonProgress {
  if (replay) return identifyAttempt({ ...progress, activeAttempt: undefined, firstAnswers: undefined, stepId, attempt: {}, attemptSeed: undefined, choiceDraft: undefined, stageDrafts: undefined, wordDecisions: undefined, reviewQueues: undefined, mastered: undefined })
  const stageDrafts = { ...progress.stageDrafts }
  if (progress.stepId && progress.choiceDraft) stageDrafts[progress.stepId] = progress.choiceDraft
  const choiceDraft = Object.prototype.hasOwnProperty.call(stageDrafts, stepId) ? stageDrafts[stepId] : undefined
  delete stageDrafts[stepId]
  return { ...progress, stepId, choiceDraft, stageDrafts: Object.keys(stageDrafts).length ? stageDrafts : undefined }
}

export function lessonResult(exercises: Exercise[], progress: LessonProgress) {
  const ids = [...new Set(exercises.filter(({ kind }) => kind !== 'word_intro').map(({ id }) => id))].filter((id) => hasScore(progress.attempt, id))
  const correct = ids.filter((id) => progress.attempt[id] === 1).length
  return { correct, total: ids.length, errors: ids.length - correct,
    percent: ids.length ? Math.round(100 * correct / ids.length) : 0, best: progress.best[completion] ?? 0 }
}

export function loadLesson(key: string, ids: string[], storage: Pick<Storage, 'getItem'>): LessonProgress {
  try {
    const parsed = JSON.parse(storage.getItem(key) ?? '{}')
    const read = (value: unknown, allowCompletion: boolean): Scores => Object.fromEntries(
      [...ids, ...(allowCompletion ? [completion] : [])].flatMap((id) => {
        const score = (value as Scores | undefined)?.[id]
        return typeof score === 'number' && Number.isInteger(score) && score >= 0 && score <= (id === completion ? 100 : 1) ? [[id, score]] : []
      }))
    const readDraft = (value: unknown): ChoiceDraft | undefined => {
      const draft = value as Partial<ChoiceDraft> | undefined
      if (!draft || typeof draft.exerciseId !== 'string' || !ids.includes(draft.exerciseId) ||
          typeof draft.optionId !== 'string') return undefined
      return { exerciseId: draft.exerciseId, optionId: draft.optionId,
        ...(draft.matchingMiss === true ? { matchingMiss: true } : {}),
        ...(draft.retry === true ? { retry: true } : {}),
        ...(draft.reviewScore === 0 || draft.reviewScore === 1 ? { reviewScore: draft.reviewScore } : {}),
        ...(Array.isArray(draft.order) && draft.order.every((id) => typeof id === 'string') ? { order: draft.order } : {}) }
    }
    const choiceDraft = readDraft(parsed.choiceDraft)
    const stageDrafts = Object.fromEntries(Object.entries(parsed.stageDrafts ?? {}).flatMap(([step, value]) => {
      const draft = readDraft(value)
      return /^[a-z0-9-]+$/.test(step) && draft ? [[step, draft]] : []
    }))
    const wordDecisions = Object.fromEntries(Object.entries(parsed.wordDecisions ?? {}).filter(([id, value]) =>
      ids.includes(id) && (value === 'known' || value === 'learn'))) as Record<string, WordDecision>
    const readIdentity = (value: unknown): AttemptIdentity | undefined => {
      const item = value as Partial<AttemptIdentity> | undefined
      if (!item || typeof item.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(item.id) ||
          typeof item.startedAt !== 'string' || !Number.isFinite(Date.parse(item.startedAt))) return
      return { id: item.id, startedAt: item.startedAt,
        ...(typeof item.lastActiveAt === 'string' && Number.isFinite(Date.parse(item.lastActiveAt)) && { lastActiveAt: item.lastActiveAt }),
        ...(typeof item.previousBest === 'number' && item.previousBest >= 0 && item.previousBest <= 100 && { previousBest: item.previousBest }) }
    }
    const readAnswers = (value: unknown): Record<string, string[]> => Object.fromEntries(
      Object.entries(value ?? {}).filter(([id, answer]) => ids.includes(id) && Array.isArray(answer) && answer.every((item) => typeof item === 'string')))
    const history = Object.fromEntries(Object.entries(parsed.history ?? {}).flatMap(([id, value]) => {
      const identity = readIdentity(value)
      const item = value as Partial<CompletedAttempt> | null
      const summary = item?.summary
      if (!identity || identity.id !== id || typeof item?.completedAt !== 'string' || !Number.isFinite(Date.parse(item.completedAt)) ||
          !summary || ![summary.correct, summary.total, summary.percent].every(Number.isInteger) ||
          summary.correct < 0 || summary.total < summary.correct || summary.percent < 0 || summary.percent > 100) return []
      return [[id, { ...identity, completedAt: item.completedAt, firstCompletion: item.firstCompletion === true, summary, scores: read(item.scores, false),
        answers: readAnswers(item.answers), partId: typeof item.partId === 'string' ? item.partId : undefined }]]
    }))
    const activeAttempt = readIdentity(parsed.activeAttempt)
    return { best: read(parsed.best, true), attempt: read(parsed.attempt, false), pending: read(parsed.pending, true),
      ...(parsed.partsVersion === 1 && { partsVersion: 1 as const }),
      ...(typeof parsed.attemptSeed === 'string' && { attemptSeed: parsed.attemptSeed }),
      ...(typeof parsed.stepId === 'string' && { stepId: parsed.stepId }),
      ...(choiceDraft && { choiceDraft }),
      ...(Array.isArray(parsed.studiedCatalogIds) && { studiedCatalogIds: parsed.studiedCatalogIds.filter(
        (id: unknown): id is string => typeof id === 'string',
      ) }),
      ...(activeAttempt && { activeAttempt }),
      ...(parsed.firstAnswers && { firstAnswers: readAnswers(parsed.firstAnswers) }),
      ...(Object.keys(history).length && { history }),
      ...(typeof parsed.firstCompletedAt === 'string' && Number.isFinite(Date.parse(parsed.firstCompletedAt)) && { firstCompletedAt: parsed.firstCompletedAt }),
      ...(parsed.mastered && { mastered: read(parsed.mastered, false) }),
      ...(parsed.reviewQueues && { reviewQueues: Object.fromEntries(Object.entries(parsed.reviewQueues).flatMap(([part, queue]) =>
        /^[a-z0-9-]+$/.test(part) && Array.isArray(queue) ? [[part, [...new Set(queue.filter((id) => ids.includes(id)))]]] : [])) }),
      ...(Object.keys(wordDecisions).length > 0 && { wordDecisions }),
      ...(Object.keys(stageDrafts).length > 0 && { stageDrafts }) }
  } catch {
    return emptyProgress()
  }
}
