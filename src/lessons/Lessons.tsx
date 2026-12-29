import { findLessonCatalogWord } from './lessonVocabulary'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Word } from '../types'
import { LearningPath } from './LearningPath'
import { lessons } from './course'
import { courseProgress, moveLessonStage } from './engine'
import { publishedLessons, stageQuestionProgress } from './readerContent'
import { masteredScores } from './reviewQueue'
import { mapLessonAccess, nextLearningNode } from './learningPath'
import type { LessonDefinition } from './lessonModel'
import { openLesson, partExercises } from './lessonModel'
import { LessonReader } from './LessonReader'
import { useLessonProgress } from './useLessonProgress'

export function Lessons({ client, userId, hasPremium = false, onReaderChange, studyWord, studyWords, catalogWords }: {
  client?: SupabaseClient | null; userId?: string; hasPremium?: boolean; onReaderChange: (active: boolean) => void; studyWord: (catalogId: string) => boolean; studyWords: (catalogIds: readonly string[]) => string[]; catalogWords: Word[]
}) {
  const { progress, save, syncErrors, storageErrors, current } = useLessonProgress(publishedLessons, client, userId)
  const [activeLessonId, setActiveLessonId] = useState<string>()
  const activeLesson = publishedLessons.find(({ id }) => id === activeLessonId)
  const previousPosition = useRef<{ key: string; top: number } | null>(null)
  useLayoutEffect(() => {
    if (activeLessonId || !previousPosition.current) return
    const { key, top } = previousPosition.current
    previousPosition.current = null
    window.scrollTo(0, top)
    const trigger = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-open-lesson]'))
      .find(button => button.dataset.openLesson === key)
    trigger?.focus({ preventScroll: true })
  }, [activeLessonId])
  const [completedMenu, setCompletedMenu] = useState(false)
  const paywall = useRef<HTMLDialogElement>(null)
  const checkpoints = publishedLessons.filter((lesson) => lesson.checkpointTitle)
  const activeProgress = activeLesson && progress[activeLesson.id]
  useEffect(() => {
    if (!activeLesson?.autoStudyCatalogIds?.length || !activeProgress) return
    const discovered = activeLesson.parts.flatMap((part) =>
      partExercises(part, activeProgress.attempt).flatMap((exercise) => {
        if (exercise.kind !== 'word_intro' || exercise.word.catalogId || exercise.word.numericValue !== undefined) return []
        const id = findLessonCatalogWord(exercise.word, catalogWords)?.catalogId
        return id ? [id] : []
      }))
    const remaining = [...new Set([...activeLesson.autoStudyCatalogIds, ...discovered])]
      .filter((id) => !activeProgress.studiedCatalogIds?.includes(id))
    if (!remaining.length) return
    const added = studyWords(remaining)
    if (added.length) {
      const latest = current(activeLesson.id)
      save(activeLesson, { ...latest, studiedCatalogIds: [...new Set([...latest.studiedCatalogIds ?? [], ...added])] })
    }
  }, [activeLesson, activeProgress, catalogWords, current, save, studyWords])

  function pathNode(number: number, title: string, lesson?: LessonDefinition) {
    const saved = lesson && progress[lesson.id]
    const questions = lesson && saved ? lesson.parts.flatMap((part) => partExercises(part, saved.attempt)) : []
    const questionProgress = saved && stageQuestionProgress(questions, lesson?.repeatErrors ? masteredScores(saved) : saved.attempt)
    const percentage = questionProgress ? Math.floor(questionProgress.completed / questionProgress.total * 100) : 0
    const completed = Boolean(saved && courseProgress(saved).completed)
    const active = saved?.activeAttempt
    const hasActive = saved?.stepId !== '@result' && Boolean(saved?.stepId || (!completed && Object.keys(saved?.attempt ?? {}).length)) &&
      !(active && saved?.history?.[active.id])
    const precedingCheckpoint = !lesson?.checkpointTitle
      ? checkpoints.find((checkpoint) => checkpoint.requiredBeforeLesson === number) : undefined
    const prerequisite = lesson?.requiresCompletion ?? precedingCheckpoint?.id
    const prerequisiteMet = !prerequisite || Boolean(progress[prerequisite] && courseProgress(progress[prerequisite]).completed)
    return { number, title, access: mapLessonAccess(Boolean(lesson), lesson?.premium ?? number > 3, hasPremium, prerequisiteMet),
      requiredCheckpoint: Boolean(lesson?.requiredBeforeLesson), checkpointId: lesson?.checkpointTitle ? lesson.id : undefined,
      totalParts: lesson?.parts.length, subtitle: lesson?.checkpointSubtitle, partOrder: lesson?.parts.find(({ partId }) => partId === saved?.stepId)?.order, completed, progress: percentage, started: hasActive,
      activeAt: hasActive ? active?.lastActiveAt ?? active?.startedAt ?? '1970-01-01T00:00:00.000Z' : undefined }
  }

  const pathLessons = lessons.flatMap((entry, index) => {
    const number = index + 1
    const lesson = publishedLessons.find((item) => !item.checkpointTitle && item.number === number)
    const node = pathNode(number, entry?.[1] ?? `Урок ${number}`, lesson)
    return [node, ...checkpoints.filter((checkpoint) => checkpoint.number === number)
      .map((checkpoint) => pathNode(number, checkpoint.checkpointTitle ?? '', checkpoint))]
  })

  const recommendation = nextLearningNode(pathLessons)

  function open(key: number | string, resume = false) {
    const node = pathLessons.find(({ number, checkpointId }) => (checkpointId ?? number) === key)
    if (!node || node.access === 'unpublished' || node.access === 'prerequisite_locked') return
    if (node.access === 'premium_locked') {
      paywall.current?.showModal()
      return
    }
    const lesson = publishedLessons.find((item) => item.checkpointTitle ? item.id === key : item.number === key)
    if (!lesson) return
    const trigger = document.activeElement as HTMLElement | null
    previousPosition.current = { key: trigger?.dataset.openLesson ?? String(key), top: window.scrollY }
    const saved = current(lesson.id)
    setCompletedMenu(node.completed && !resume)
    if (!node.completed || resume) save(lesson, openLesson(lesson, saved))
    setActiveLessonId(lesson.id)
    onReaderChange(true)
  }

  function close() {
    setActiveLessonId(undefined)
    onReaderChange(false)
  }

  const storageError = activeLesson ? storageErrors[activeLesson.id] : Object.values(storageErrors).some(Boolean)
  const syncError = activeLesson ? syncErrors[activeLesson.id] : Object.values(syncErrors).some(Boolean)
  const warnings = <>
    {storageError && <p role="status" className="lesson-feedback">Хранилище устройства недоступно. Обновление страницы может сбросить текущую попытку.</p>}
    {syncError && !storageError && <p role="status" className="lesson-feedback">Облако пока недоступно. Урок сохраняется на этом устройстве.</p>}
  </>
  if (activeLesson) return <LessonReader key={activeLesson.id} lesson={activeLesson} progress={progress[activeLesson.id]}
    completedMenu={completedMenu}
    onResume={() => {
      save(activeLesson, openLesson(activeLesson, current(activeLesson.id)))
      setCompletedMenu(false)
    }}
    onReplay={() => {
      save(activeLesson, moveLessonStage(current(activeLesson.id), activeLesson.parts[0].partId, true))
      setCompletedMenu(false)
    }}
    current={() => current(activeLesson.id)} save={(next) => save(activeLesson, next)}
    onClose={close} studyWord={studyWord} catalogWords={catalogWords} cloud={Boolean(userId)} warnings={warnings} />

  return <section className="learning-path-screen" aria-labelledby="lessons-heading">
    {warnings}
    <LearningPath lessons={pathLessons} recommended={recommendation?.checkpointId ?? recommendation?.number}
      words={catalogWords} studyWord={studyWord} onOpen={open} />
    <dialog ref={paywall} className="reader-exit" aria-labelledby="premium-title">
      <h2 id="premium-title">Урок доступен с Premium</h2>
      <p>Первые три урока книги доступны бесплатно.</p>
      <form method="dialog" className="reader-exit__actions">
        <button className="tactile-button tactile-button--primary" autoFocus>К карте уроков</button>
      </form>
    </dialog>
  </section>
}
