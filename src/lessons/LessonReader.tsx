import { Award, BadgeArt } from '../PlayArt'
import { findLessonCatalogWord } from './lessonVocabulary'
import { wordOrderBank } from './wordBank'
import { soundFeedback } from '../domain/soundFeedback'
import type { SoundEvent } from '../domain/soundFeedback'
import { useStudyPronunciation } from '../useStudyPronunciation'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { bestAttempt, completeLesson, courseProgress, finishWordIntro, hasScore, lessonResult, markAnswer, markWordDecision, moveLessonStage, wordOrderReady } from './engine'
import type { Exercise, LessonProgress, WordIntro } from './engine'
import { adjacentPart, firstIncompletePart, nextPartId, partExercises } from './lessonModel'
import type { LessonDefinition } from './lessonModel'
import { stageQuestionProgress, referencesForExercise } from './readerContent'
import { exerciseLabels, exerciseTemplate, isFillBlank, isMultipleChoice, usesChoiceDraft } from './lessonTemplates'
import { checkRetry, continueRetry, masteredScores, practiceFinished, reviewQuestions } from './reviewQueue'
import { MatchingCard } from './MatchingCard'
import { foundMatchingPairs, recordMatchingPair } from './matchingProgress'
import { BookChoiceCard } from './BookChoiceCard'
import { ExerciseCard } from './ExerciseCard'
import { NewWordCard } from './NewWordCard'
import { ReaderAction, ReaderHeader } from './ReaderLayout'
import { LessonExitDialog } from './LessonExitDialog'
import { LessonResult } from './LessonResult'
import { TheoryCard } from './TheoryCard'
import { LessonReferenceSheet } from './LessonReferenceSheet'
import type { Word } from '../types'
import { studyGrammarRows } from '../domain/grammar'

export function LessonReader({ lesson, progress, current, save, onClose, studyWord, catalogWords, cloud, warnings, completedMenu, onReplay, onResume }: {
  lesson: LessonDefinition; progress: LessonProgress; current: () => LessonProgress; save: (progress: LessonProgress) => void
  onClose: () => void; studyWord: (catalogId: string) => boolean; catalogWords: Word[]; cloud: boolean; warnings: ReactNode; completedMenu: boolean; onReplay: () => void; onResume: () => void
}) {
  const { pronounce, stop, speechMessage, audioStatus } = useStudyPronunciation()
  const playbackFailed = audioStatus === 'missing' || audioStatus === 'error'
  useEffect(() => {
    if (!playbackFailed) return
    const hide = window.setTimeout(stop, 2900)
    return () => window.clearTimeout(hide)
  }, [playbackFailed, stop])
  const [showBest, setShowBest] = useState(false)
  const [answered, setAnswered] = useState<Exercise>()
  const reader = useRef<HTMLDivElement>(null)
  const [actionTarget, setActionTarget] = useState<HTMLDivElement | null>(null)
  const exitDialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const { parts } = lesson
  const exercises = parts.flatMap((part) => partExercises(part, progress.attempt))
  const result = completedMenu || progress.stepId === '@result'
  const best = courseProgress(progress).bestResult ?? 0
  const finishedAttempt = progress.activeAttempt && progress.history?.[progress.activeAttempt.id]
  const savedSummary = finishedAttempt ? finishedAttempt.summary : undefined
  const resumable = progress.stepId && progress.stepId !== '@result' && !finishedAttempt
  const partScores = lesson.repeatErrors ? masteredScores(progress) : progress.attempt
  const part = parts.find((item) => item.partId === progress.stepId) ?? firstIncompletePart(parts, partScores) ?? parts[parts.length - 1]
  const partQuestions = partExercises(part, progress.attempt)
  const draftQuestion = partQuestions.find(({ id }) => id === progress.choiceDraft?.exerciseId)
  const firstQuestion = partQuestions.find(({ id }) => !hasScore(progress.attempt, id))
  const retryQueue = lesson.repeatErrors && !firstQuestion ? reviewQuestions(part.partId, partQuestions, progress) : []
  const active = answered ?? ((usesChoiceDraft(draftQuestion) || draftQuestion?.kind === 'matching_pairs') ? draftQuestion : undefined)
    ?? firstQuestion ?? partQuestions.find(({ id }) => id === retryQueue[0])
  const retrying = Boolean(progress.choiceDraft?.retry || (!draftQuestion && active?.id && active.id === retryQueue[0]))
  const matchingExercise = !result && (active ?? (partQuestions.length === 1 ? partQuestions[0] : undefined))
  const matching = matchingExercise && matchingExercise.kind === 'matching_pairs' && matchingExercise.matchingMode !== 'submit'
    ? matchingExercise : undefined
  const bookChoice = !result && usesChoiceDraft(active) ? active : undefined
  const choiceOptions = bookChoice && bookChoice.kind !== 'free_text_translation' ? bookChoice.options : []
  const selectedOption = bookChoice?.kind === 'free_text_translation'
    ? (draftQuestion?.id === bookChoice.id ? progress.choiceDraft?.optionId : undefined)
    : choiceOptions.find(({ id }) => progress.choiceDraft?.exerciseId === bookChoice?.id &&
    progress.choiceDraft?.optionId === id)?.id
  const draftOrder = progress.choiceDraft?.exerciseId === bookChoice?.id ? progress.choiceDraft?.order ?? [] : []
  const bank = bookChoice?.kind === 'word_order' ? wordOrderBank(bookChoice, draftOrder, progress.attemptSeed) : []
  const selectedOrder = [...new Set(draftOrder)].filter((id) => bank.some((option) => option.id === id))
  const newWord = !result && active?.kind === 'word_intro' ? active : undefined
  const catalogWord = newWord && findLessonCatalogWord(newWord.word, catalogWords)
  const catalogForms = studyGrammarRows(catalogWord?.partOfSpeech, catalogWord?.grammaticalForms).map(({ value }) => value)
  const introForms = catalogForms.length ? catalogForms : newWord?.word.forms?.split(', ') ?? []
  const fillBlankStep = isFillBlank(bookChoice)
  const multipleChoiceStep = isMultipleChoice(bookChoice)
  const wordOrderStep = bookChoice?.kind === 'word_order' || bookChoice?.kind === 'free_text_translation'
  const theoryPresentation = !result && part.kind === 'theory' ? part.presentation : undefined
  const keyPhrasesStep = !result && part.templateType === 'phrases'
  const references = active && !result ? referencesForExercise(lesson.references ?? [], active.id) : []
  const playPhrase = (text: string, language: 'et' | 'ru' = 'et') => pronounce(text, language, lesson.phrasePronunciation)
  const reference = references.length > 0
    ? <LessonReferenceSheet key={active?.id} references={references} onPlayPhrase={playPhrase} />
    : undefined
  const matchedPairs = matching ? foundMatchingPairs(matching, progress) : []
  const stageProgress = result || matching ? undefined : stageQuestionProgress(partQuestions, partScores, active?.id)

  useLayoutEffect(() => {
    stop()
    reader.current?.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [part.partId, result, active?.id, stop])

  useLayoutEffect(() => {
    if (!bookChoice && active?.kind !== 'matching_pairs') return
    const latest = current()
    if (!latest.attemptSeed) save({ ...latest, attemptSeed: crypto.getRandomValues(new Uint32Array(1))[0].toString(36) })
  }, [bookChoice, active, current, save, progress.attemptSeed])

  function navigate(stepId: string, replay = false) {
    setAnswered(undefined)
    save(moveLessonStage(current(), stepId, replay))
  }

  function commitFeedback(previous: LessonProgress, next: LessonProgress, outcome?: Exclude<SoundEvent, 'lessonComplete'>) {
    if (next !== previous) save(next)
    if (previous.stepId !== '@result' && next.stepId === '@result') soundFeedback.play('lessonComplete')
    else if (outcome) soundFeedback.play(outcome)
  }

  function commitAnswer(previous: LessonProgress, next: LessonProgress, score?: number) {
    if (next === previous || score === undefined) return
    commitFeedback(previous, next, score === 1 ? 'correct' : 'incorrect')
  }

  function saveWordVisit(previous: LessonProgress, nextProgress: LessonProgress, item: WordIntro) {
    if (previous === nextProgress) return
    const stageFinished = hasScore(nextProgress.attempt, item.id) &&
      partQuestions.every(({ id }) => hasScore(nextProgress.attempt, id))
    commitFeedback(previous, stageFinished ? enterNextPart(nextProgress) : nextProgress)
  }

  function enterNextPart(previous: LessonProgress) {
    if (previous.stepId !== part.partId) return previous
    const destination = nextPartId(parts, part.partId, lesson.repeatErrors ? masteredScores(previous) : previous.attempt)
    const next = moveLessonStage({ ...previous, choiceDraft: undefined }, destination)
    return destination === '@result' ? completeLesson(next, exercises, cloud, part.partId) : next
  }

  function advancePart() {
    setAnswered(undefined)
    const previous = current()
    commitFeedback(previous, enterNextPart(previous))
  }

  function close() {
    if (result && !completedMenu) save({ ...current(), stepId: undefined })
    onClose()
  }

  const sectionName = lesson.checkpointTitle
    ? lesson.checkpointTitle.startsWith('Закрепление') ? lesson.checkpointTitle : `Закрепление ${lesson.number}`
    : `Урок ${lesson.number}`
  const headerTitle = result ? 'Результат' : `${sectionName} · часть ${part.order}`
  const previousStage = completedMenu || finishedAttempt ? undefined : adjacentPart(parts, result ? '@result' : part.partId, -1)
  const confirmExit = () => exitDialog.current?.showModal()
  return <section className={`lesson-reader${keyPhrasesStep ? ' lesson-reader--key-phrases' : newWord ? ' lesson-reader--word-intro' : multipleChoiceStep || fillBlankStep || wordOrderStep ? ' lesson-reader--choice' : theoryPresentation?.tone === 'theory' ? ' lesson-reader--theory-footer' : matching ? ' lesson-reader--matching' : ''}`} aria-labelledby="reader-heading"
    onKeyDown={(event) => { if (event.key === 'Escape') { if (completedMenu) onClose(); else confirmExit() } }}>
    <ReaderHeader headingRef={heading} title={headerTitle}
      onBack={completedMenu ? onClose : previousStage ? () => navigate(previousStage.partId) : undefined}
      backLabel={completedMenu ? 'К карте уроков' : undefined}
      onClose={completedMenu ? onClose : confirmExit} progress={stageProgress} />
    <LessonExitDialog dialogRef={exitDialog} onExit={close} />
    <div className="reader-scroll" ref={reader}>
      <div className="reader-content">
      {warnings}
      <span className={playbackFailed ? 'reader-toast' : 'sr-only'} role="status">{speechMessage}</span>
      {result ? <div className="reader-panel">
        {completedMenu ? showBest ? <LessonResult bestOnly best={best}
          detail={bestAttempt(progress)?.summary} /> : <div className="reader-result">
          <Award/>
          <h2>{lesson.checkpointTitle ? sectionName : `Урок ${lesson.number} завершён`}</h2>
          <p>Лучший результат: {best}%</p>
        </div> : <LessonResult checkpoint={!!lesson.checkpointTitle} summary={savedSummary ? { ...savedSummary, errors: savedSummary.total - savedSummary.correct, best } :
          lessonResult(exercises, progress)}
          improvement={finishedAttempt?.previousBest === undefined ? undefined :
            finishedAttempt.summary.percent === best ? finishedAttempt.summary.percent - finishedAttempt.previousBest : undefined} />}
        <ReaderAction target={actionTarget}>
          {completedMenu ? <>
            {resumable && <button className="tactile-button tactile-button--primary" onClick={() => { setShowBest(false); onResume() }}>
              Продолжить повторение
            </button>}
            <button className={resumable ? 'lesson-option reader-result__replay' : 'tactile-button tactile-button--primary'}
              onClick={() => { setShowBest(false); onReplay() }}>
              {resumable ? 'Начать заново' : lesson.checkpointTitle ? 'Повторить закрепление' : 'Повторить урок'}
            </button>
            {!showBest && <button className="lesson-option reader-result__replay" onClick={() => setShowBest(true)}>Посмотреть результат</button>}
          </> : <>
            <button className="tactile-button tactile-button--primary" onClick={close}>Завершить</button>
            <button className="lesson-option reader-result__replay" onClick={() => navigate(parts[0].partId, true)}>Пройти ещё раз</button>
          </>}
        </ReaderAction>
      </div> : <>
        <div className="reader-panel" key={active?.id ?? part.partId}>
          {part.examples?.length ? <aside aria-label="Образцы">
            <p className="reader-instruction">{part.examples.length === 1 ? 'Образец' : 'Образцы'}</p>
            {part.examples.map((example) => <p key={example}>{example}</p>)}
          </aside> : null}
          {!fillBlankStep && !wordOrderStep && reference}
          {part.kind === 'theory' ? <>
            {(keyPhrasesStep || theoryPresentation?.introLabel) && <div className="reader-phrase-intro">
              <BadgeArt kind="flight"/>
              <p className="lesson-accent-heading">{keyPhrasesStep ? exerciseLabels.phrasesIntro : theoryPresentation?.introLabel}</p>
              <h2>{keyPhrasesStep ? exerciseLabels.phrasesTitle : part.title}</h2>
            </div>}
            {part.panels.map((panel, panelIndex) => <TheoryCard key={panelIndex} panel={panel} onPlayPhrase={playPhrase} />)}
          </> : matching ? <MatchingCard key={matching.id} actionTarget={actionTarget} matched={matchedPairs}
            pairs={matching.pairs} shuffleKey={`${progress.attemptSeed ?? ''}:${matching.id}`} prompt={matching.instruction ?? exerciseLabels.matchingPairs}
            leftLabel={matching.columnLabels?.left ?? 'Левая колонка'} rightLabel={matching.columnLabels?.right ?? 'Правая колонка'}
            onMatch={(left, right) => {
              const previous = current()
              const nextProgress = recordMatchingPair(matching, previous, left, right, exercises, cloud, lesson.repeatErrors)
              commitFeedback(previous, nextProgress, left === right ? 'correct' : 'incorrect')
            }}
            onContinue={() => {
              const previous = current()
              if (!hasScore(previous.attempt, matching.id)) return
              if (practiceFinished(partQuestions, previous, lesson.repeatErrors)) advancePart()
              else save({ ...previous, choiceDraft: undefined })
            }} /> : bookChoice ? <BookChoiceCard key={bookChoice.id} actionTarget={actionTarget} exercise={bookChoice} attemptSeed={progress.attemptSeed ?? ''} selected={selectedOption}
            score={retrying ? progress.choiceDraft?.reviewScore : progress.attempt[bookChoice.id]} order={selectedOrder} bank={bank} reference={reference}
            onPlayAudio={(text) => pronounce(text, (bookChoice.kind === 'multiple_choice' ? bookChoice.promptLanguage ?? bookChoice.book?.language : undefined) ?? 'ru')}
            onOrder={(order) => {
              const previous = current()
              if (retrying ? previous.choiceDraft?.reviewScore === undefined : !hasScore(previous.attempt, bookChoice.id)) {
                save({ ...previous, choiceDraft: { exerciseId: bookChoice.id, optionId: '', order, retry: retrying || undefined } })
              }
            }}
            onSelect={(optionId) => {
              const previous = current()
              if (retrying ? previous.choiceDraft?.reviewScore !== undefined : hasScore(previous.attempt, bookChoice.id)) return
              save({ ...previous, choiceDraft: { exerciseId: bookChoice.id, optionId, retry: retrying || undefined } })
            }} onCheck={() => {
              const previous = current()
              const draft = previous.choiceDraft
              if (draft?.exerciseId !== bookChoice.id || (!retrying && hasScore(previous.attempt, bookChoice.id))) return
              const inputs = bookChoice.kind === 'word_order' ? selectedOrder : [draft.optionId]
              const ready = bookChoice.kind === 'word_order' ? wordOrderReady(bookChoice, inputs.length, bank)
                : bookChoice.kind === 'free_text_translation' || choiceOptions.some(({ id }) => id === draft.optionId)
              if (ready && inputs.length) {
                const next = retrying ? checkRetry(previous, bookChoice, inputs) :
                  markAnswer(previous, bookChoice, inputs, exercises, cloud, lesson.repeatErrors)
                commitAnswer(previous, next, retrying ? next.choiceDraft?.reviewScore : next.attempt[bookChoice.id])
              }
            }} onContinue={() => {
              const previous = current()
              if (previous.choiceDraft?.exerciseId !== bookChoice.id || !hasScore(previous.attempt, bookChoice.id)) return
              const next = retrying ? continueRetry(previous, part.partId, retryQueue) : { ...previous, choiceDraft: undefined }
              if (next === previous) return
              commitFeedback(previous, practiceFinished(partQuestions, next, lesson.repeatErrors) ? enterNextPart(next) : next)
            }} /> : newWord ? <NewWordCard key={newWord.id} actionTarget={actionTarget} word={newWord.word}
            forms={introForms} onPlayPrompt={newWord.word.numericValue === undefined ? undefined : playPhrase} revealed={progress.wordDecisions?.[newWord.id] === 'learn'}
            onKnow={() => {
              const previous = current()
              saveWordVisit(previous, markWordDecision(previous, newWord, 'known', exercises, cloud), newWord)
            }}
            onLearn={() => {
              const previous = current()
              if (previous.wordDecisions?.[newWord.id] === 'learn') return true
              const id = catalogWord?.catalogId ?? newWord.word.catalogId
              if (hasScore(previous.attempt, newWord.id)) return false
              const queued = Boolean(id && studyWord(id))
              save(markWordDecision(previous, newWord, 'learn', exercises, cloud))
              return queued
            }}
            onContinue={() => {
              const previous = current()
              saveWordVisit(previous, finishWordIntro(previous, newWord, exercises, cloud), newWord)
            }} /> : active && exerciseTemplate(active) === 'unsupported' ?
            <p role="status">Этот тип задания пока не поддерживается.</p>
          : active?.kind === 'matching_pairs' ? <ExerciseCard key={active.id} actionTarget={actionTarget} exercise={active} attemptSeed={progress.attemptSeed ?? ''} onAnswer={(answer) => {
            setAnswered(active)
            const previous = current()
            const next = markAnswer(previous, active, answer, exercises, cloud)
            commitAnswer(previous, next, next.attempt[active.id])
          }} onContinue={() => setAnswered(undefined)} /> : <p>Упражнения этого шага завершены.</p>}
        </div>
        {!active && !matching && <ReaderAction target={actionTarget}>
          <button className="tactile-button tactile-button--primary" onClick={advancePart}>Продолжить</button>
        </ReaderAction>}
      </>}
      </div>
    </div>
    <div className="reader-action" ref={setActionTarget} />
  </section>
}
