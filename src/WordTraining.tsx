import { Award } from './PlayArt'
import { useEffect, useRef, useState } from 'react'
import { ReaderAction, ReaderHeader } from './lessons/ReaderLayout'
import { WordStudyCard } from './lessons/WordStudyCard'
import { studyGrammarRows } from './domain/grammar'
import type { Word } from './types'

export function wordForms(word: Word) {
  const forms = studyGrammarRows(word.partOfSpeech, word.grammaticalForms).map(({ value }) => value)
  return forms.length ? forms : word.forms?.split(', ').filter(Boolean) ?? []
}

export function WordTraining({ warmup, onAgain, mode, word, total, completed, catalogEmpty, allLearned, onClose, onClassify, onReview, onNext }: {
  warmup?: { known: number; learning: number }; onAgain?: () => void
  mode: 'new' | 'review'; word?: Word; total: number; completed: number; catalogEmpty: boolean; allLearned: boolean; onClose: () => void
  onClassify: (known: boolean) => boolean; onReview: (known: boolean) => boolean; onNext: () => void
}) {
  const [target, setTarget] = useState<HTMLDivElement | null>(null)
  const [revealed, setRevealed] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const discovery = mode === 'new'
  const reverse = !discovery && word?.progress === 2
  const scroll = useRef<HTMLDivElement>(null)
  useEffect(() => {
    scroll.current?.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [word?.id, reverse])
  const finished = warmup && !word && warmup.known + warmup.learning > 0
  const emptyTitle = finished ? 'Разминка пройдена!' : catalogEmpty && discovery ? 'Общий словарь пока пуст'
    : allLearned ? 'Все доступные слова выучены'
    : discovery ? 'Больше нет новых слов'
    : completed ? 'Слова этой тренировки выучены' : 'Пока нечего изучать'

  function advance() {
    setRevealed(false)
    onNext()
  }

  return <section className="lesson-reader lesson-reader--word-intro word-training" aria-labelledby="reader-heading"
    onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}>
    <ReaderHeader title={warmup ? (word ? 'Разминка · ' + (completed + 1) + ' из ' + total : 'Разминка') : discovery ? 'Новые слова' : 'Изучение'} headingRef={heading} onClose={onClose} closeLabel="Закрыть тренировку"
      progress={total > 0 ? { total, completed, label: 'Прогресс тренировки' } : undefined} />
    <div className="reader-scroll" ref={scroll}><div className="reader-content"><div className="reader-panel">
      {word ? <div className="word-intro" key={String(word.id) + String(reverse)}>
        <div className="word-training__prompt">
          <h2 className="lesson-accent-heading">{discovery ? 'Знаешь это слово?' : 'Вспомни перевод'}</h2>
          {!discovery && <span className="reader-instruction">{reverse ? 'RU → ET' : 'ET → RU'}</span>}
        </div>
        <WordStudyCard prompt={reverse ? word.russian : word.estonian} answer={reverse ? word.estonian : word.russian}
          promptLanguage={reverse ? 'ru' : 'et'} answerLanguage={reverse ? 'et' : 'ru'} formsLanguage="et"
          forms={reverse && !revealed ? [] : wordForms(word)} revealed={revealed} />
      </div> : <div className="complete-state">
        <Award kind={finished || completed || allLearned ? 'cup' : 'deck'}/>
        <h2 role="status">{emptyTitle}</h2>
        {finished && <dl className="warmup-stats">
          <div><dt>Знаю</dt><dd>{warmup.known}</dd></div>
          <div><dt>Учу</dt><dd>{warmup.learning}</dd></div>
        </dl>}
        <p>{finished ? 'В «Изучении» можно повторить эти слова и проверить перевод в обратную сторону.'
          : catalogEmpty && discovery ? 'Опубликованные слова появятся в общем словаре.'
          : allLearned ? 'В общем словаре можно вернуть слово в изучение.'
          : discovery ? 'Можно повторить знакомые слова или заглянуть в словарь.'
          : 'Выбери слова в словаре или начни с разминки.'}</p>
      </div>}
    </div></div></div>
    <div className="reader-action" ref={setTarget} />
    <ReaderAction target={target}>
      {!word ? <div className="training-finish">
        {finished && onAgain && <button type="button" className="tactile-button tactile-button--primary" onClick={onAgain}>Ещё раунд</button>}
        <button type="button" className={finished && onAgain ? 'finish-back' : 'tactile-button tactile-button--primary'} onClick={onClose}>К тренировке</button>
      </div>
        : discovery && !revealed ? <div className="word-intro__actions">
          <button type="button" className="tactile-button tactile-button--green" onClick={() => onClassify(true)}>Знаю</button>
          <button type="button" className="tactile-button word-intro__learn" onClick={() => { if (onClassify(false)) setRevealed(true) }}>Учить</button>
        </div> : !discovery && revealed ? <div className="word-intro__actions">
          <button type="button" className="tactile-button word-intro__learn" onClick={() => { if (onReview(false)) setRevealed(false) }}>Не выучил</button>
          <button type="button" className="tactile-button tactile-button--green" onClick={() => { if (onReview(true)) setRevealed(false) }}>Выучил</button>
        </div> : <button type="button" className="tactile-button tactile-button--primary"
          onClick={discovery ? advance : () => setRevealed(true)}>{discovery ? 'Продолжить' : 'Показать перевод'}</button>}
    </ReaderAction>
  </section>
}
