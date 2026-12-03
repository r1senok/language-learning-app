export type LessonAccess = 'available' | 'premium_locked' | 'prerequisite_locked' | 'unpublished'
export type PathLesson = {
  number: number
  title: string
  checkpointId?: string
  requiredCheckpoint?: boolean
  subtitle?: string
  partOrder?: number
  access: LessonAccess
  completed: boolean
  progress: number
  started: boolean
  activeAt?: string
}

export function lessonAccess(published: boolean, premiumRequired: boolean, hasPremium: boolean, prerequisiteMet = true): LessonAccess {
  if (!published) return 'unpublished'
  if (!prerequisiteMet) return 'prerequisite_locked'
  return premiumRequired && !hasPremium ? 'premium_locked' : 'available'
}

// Keep the full course open while the access rules are paused.
const restrictPublishedLessons = false

export function mapLessonAccess(published: boolean, premiumRequired: boolean, hasPremium: boolean, prerequisiteMet: boolean, enforcePrerequisite = false) {
  return lessonAccess(published, restrictPublishedLessons && premiumRequired, hasPremium,
    !(restrictPublishedLessons || enforcePrerequisite) || prerequisiteMet)
}

export function learningPath(lessons: readonly PathLesson[]) {
  return lessons.map((lesson) => ({
    ...lesson,
    status: lesson.completed ? 'completed' as const : lesson.started ? 'in_progress' as const : 'not_started' as const,
  }))
}

export function nextLearningNode(lessons: readonly PathLesson[]) {
  const active = lessons.filter((lesson) => lesson.access === 'available' && lesson.activeAt)
    .sort((left, right) => (right.activeAt ?? '').localeCompare(left.activeAt ?? ''))[0]
  if (active) return active

  const lastCompleted = lessons.reduce((last, lesson, index) => lesson.completed && !lesson.checkpointId ? index : last, -1)
  return lessons.slice(lastCompleted + 1).find((lesson) =>
    lesson.access === 'available' && !lesson.completed && (!lesson.checkpointId || lesson.requiredCheckpoint))
}
