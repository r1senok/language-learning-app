import { Award } from '../PlayArt'
import type { lessonResult } from './engine'

export function LessonResult(props: { summary: ReturnType<typeof lessonResult>; improvement?: number; checkpoint?: boolean } |
  { bestOnly: true; best: number; detail?: { correct: number; total: number } }) {
  if ('bestOnly' in props) return <div className="reader-result">
    <Award/>
    <h2>Лучший результат</h2>
    <strong className="reader-result__percent">{props.best}%</strong>
    {props.detail && <dl className="reader-result__stats">
      <div><dt>С первого раза</dt><dd>{props.detail.correct} из {props.detail.total}</dd></div>
      <div><dt>Для повтора</dt><dd>{props.detail.total - props.detail.correct}</dd></div>
    </dl>}
  </div>
  const { summary, improvement } = props
  const { correct, total, errors, percent, best } = summary
  return <div className="reader-result">
    <Award/>
    <h2>{props.checkpoint ? 'Закрепление пройдено!' : 'Урок завершён!'}</h2>
    <p>{percent === 100 ? 'Отличная работа! Все ответы верны.' :
      percent >= 70 ? 'Здорово получилось! Продолжай в том же духе.' :
        'Ещё один шаг! С каждым разом будет легче.'}</p>
    <strong className="reader-result__percent" aria-label={`Правильных ответов: ${percent}%`}>{percent}%</strong>
    {improvement !== undefined && improvement > 0 && <p role="status">Новый рекорд! +{improvement} п. п.</p>}
    <dl className="reader-result__stats">
      <div><dt>С первого раза</dt><dd>{correct} из {total}</dd></div>
      <div><dt>Для повтора</dt><dd>{errors}</dd></div>
      <div><dt>Лучший результат</dt><dd>{best}%</dd></div>
    </dl>
  </div>
}
