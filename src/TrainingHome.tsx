import { Deck, Glyph } from './CourseArt'

export function StudyCount({ count }: { count: number }) {
  return <span className="study-count">{count}</span>
}

export function TrainingHome({ total, active, learned, loading, onStart, onOpenCatalog }: {
  total: number; active: number; learned: number; loading: boolean
  onStart: (mode: 'new' | 'review') => void; onOpenCatalog: (status?: string) => void
}) {
  return <section className="screen training-home" aria-labelledby="training-heading">
    <div className="training-summary">
      <Deck/>
      <h1 id="training-heading">Тренировка</h1>
      <dl className="training-stats">
        <div><dt>Всего слов</dt><dd>{total}</dd></div>
        <div><dt>Изучаю</dt><dd>{active}</dd></div>
        <div><dt>Выучено</dt><dd>{learned}</dd></div>
      </dl>
    </div>
    <div className="training-home__actions">
      <button type="button" disabled={loading} onClick={() => onStart('new')}>
        <span><Glyph name="words"/></span>
        <span><b>Новые слова</b><small>Выбери слова для изучения</small></span><Glyph name="next"/>
      </button>
      <button type="button" disabled={loading} onClick={() => active ? onStart('review') : onOpenCatalog('new')}>
        <span><Glyph name="refresh"/></span>
        <span><b>Изучение <StudyCount count={active}/></b><small>{active ? 'Вспомни перевод в обе стороны' : 'Добавь первое слово из словаря'}</small></span><Glyph name="next"/>
      </button>
      <button type="button" onClick={() => onOpenCatalog()}>
        <span><Glyph name="list"/></span>
        <span><b>Общий словарь</b><small>Поиск, формы и переводы</small></span><Glyph name="next"/>
      </button>
      {!!learned && <button type="button" onClick={() => onOpenCatalog('learned')}>
        <span><Glyph name="trophy"/></span><span><b>Выученные слова</b><small>Можно вернуть в изучение</small></span><Glyph name="next"/>
      </button>}
    </div>
  </section>
}
