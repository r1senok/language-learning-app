import { warmupLimit } from './domain/wordTraining'
import { Glyph } from './CourseArt'
import { BadgeArt, Beacon, wordCount } from './PlayArt'

export function StudyCount({ count }: { count: number }) {
  return <span className="study-count">{count}</span>
}

export function TrainingHome({ total, active, learned, fresh, loading, onStart, onOpenCatalog }: {
  total: number; active: number; learned: number; fresh: number; loading: boolean
  onStart: (mode: 'new' | 'review', quick?: boolean) => void; onOpenCatalog: (status?: string) => void
}) {
  const count = Math.min(fresh, warmupLimit)
  return <section className="screen training-home" aria-labelledby="training-heading">
    <h1 id="training-heading">Тренировка</h1>
    <div className="training-summary">
      <Beacon/>
      <div>
        <h2>{count ? 'Разминка' : active ? 'Ещё круг?' : 'Отличная работа!'}</h2>
        <p>{count ? 'Узнаем новые слова?' : active ? 'Вспомним знакомые слова' : 'Новых слов пока нет'}</p>
        <button type="button" className="tactile-button tactile-button--primary warmup"
          disabled={loading} onClick={() => count ? onStart('new', true) : active ? onStart('review') : onOpenCatalog()}>
          <Glyph name="play"/>{count ? wordCount(count) : active ? 'Повторить' : 'К словарю'}
        </button>
      </div>
    </div>
    <div className="training-home__actions">
      <button type="button" disabled={loading || !fresh} onClick={() => onStart('new')}>
        <BadgeArt kind="deck"/><b>Новые слова</b><small>{fresh ? wordCount(fresh) : 'Все знакомы'}</small><Glyph name="next"/>
      </button>
      <button type="button" disabled={loading} onClick={() => active ? onStart('review') : onOpenCatalog('new')}>
        <BadgeArt kind="flight"/><b>Изучение</b><small>{active ? wordCount(active) : 'Выбрать слова'}</small><Glyph name="next"/>
      </button>
      <button type="button" onClick={() => onOpenCatalog()}>
        <BadgeArt kind="book"/><b>Общий словарь</b><small>{wordCount(total)}</small><Glyph name="next"/>
      </button>
      <button type="button" onClick={() => onOpenCatalog('learned')}>
        <BadgeArt kind="cup"/><b>Выучено</b><small>{wordCount(learned)}</small><Glyph name="next"/>
      </button>
    </div>
  </section>
}
