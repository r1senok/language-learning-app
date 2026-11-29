import { useEffect, useId, useRef, useState } from 'react'
import { learningPath } from './learningPath'
import type { PathLesson } from './learningPath'

const stops = [50, 73, 50, 27] as const
const symbols = {
  flag: <><path d="M4 3v18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><path d="M5 4c6-3 8 6 16 3-5 10-10 2-16 5Z" /></>,
  heart: <><path d="M12 13 6.5 7.5C2 3 9-1 12 4c3-5 10-1 5.5 3.5Z" /><path d="M5 15h4l4 2-1 1h4l4-2c2 1 1 3-1 4l-6 2-8-2Zm-4 0h3v6H1z" /></>,
  star: <path d="m12 1.5 3.2 6.6 7.3 1.1-5.2 5.1 1.2 7.2-6.5-3.4-6.5 3.4 1.2-7.2-5.2-5.1 7.3-1.1z" />,
  voice: <><path d="M2 10h5l10-4v12L7 14H2zm3 4h3l1 7H6z" /><path d="m20 9 2-1m-2 4h3m-3 3 2 1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></>,
  chat: <><path d="M2 9a6.5 6.5 0 1 1 11 4.7V17l-4-1.6A6.5 6.5 0 0 1 2 9Z" /><circle cx="18.5" cy="15.5" r="2.6" /><path d="M14 23v-1a4.5 4.5 0 0 1 9 0v1z" /></>,
  clock: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 4" fill="none" stroke="var(--tile-face)" strokeWidth="1.8" strokeLinecap="round" /></>,
  check: <path d="m5 12 4 4L19 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />,
}
const lessonSymbols = ['flag', 'heart', 'voice', 'chat', 'clock', 'star'] as const

function PathScenery() {
  return <svg className="learning-path__scenery" viewBox="0 0 390 640" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="learning-path-sky" x2="0" y2="1">
        <stop stopColor="#eaf5fd" stopOpacity="0" />
        <stop offset=".28" stopColor="#eaf5fd" />
        <stop offset=".72" stopColor="#edf6fc" />
        <stop offset="1" stopColor="#edf6fc" stopOpacity="0" />
      </linearGradient>
      <path id="learning-path-cloud" d="M3 20a3 3 0 0 1-1-6c.6-5 5-7 9-6a7 7 0 0 1 13-2c4-3 10-1 11 4 6-1 9 3 9 7 0 2-1 3-3 3Z" />
    </defs>
    <path d="M209 70C235 165 135 169 103 181 20 211 54 272 153 278c87 5 198-23 185 22-15 54-119 40-126 98-6 56 145 12 92 89-35 50-150 7-225 68-25 20 6 50 30 73" fill="none" stroke="url(#learning-path-sky)" strokeWidth="76" />
    <g fill="#e7f3fc">
      <use href="#learning-path-cloud" x="96" y="60" />
      <use href="#learning-path-cloud" transform="translate(282 37) scale(1.15)" />
      <use href="#learning-path-cloud" x="34" y="134" />
      <use href="#learning-path-cloud" x="322" y="115" />
      <use href="#learning-path-cloud" transform="translate(82 210) scale(.76)" />
      <use href="#learning-path-cloud" x="298" y="271" />
      <use href="#learning-path-cloud" x="39" y="376" />
      <use href="#learning-path-cloud" x="82" y="465" />
      <use href="#learning-path-cloud" x="316" y="505" />
      <use href="#learning-path-cloud" x="232" y="562" />
      <path d="M265 287c-8 14 14 15 25 18 15 4 41 12 46-2 4-13-60-30-71-16Z" fill="#ddecfa" />
    </g>
  </svg>
}

export function LearningPath({ lessons, recommended, onOpen }: {
  lessons: readonly PathLesson[]; recommended?: number | string; onOpen: (key: number | string, resume: boolean) => void
}) {
  const path = learningPath(lessons)
  const [selected, setSelected] = useState<number | string>()
  const popup = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const popupId = useId()

  useEffect(() => {
    const card = popup.current
    if (selected === undefined || !card) return

    card.querySelector('button')?.focus({ preventScroll: true })
    card.scrollIntoView({ block: 'nearest' })
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !card?.contains(event.target) && !trigger.current?.contains(event.target)) {
        setSelected(undefined)
      }
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setSelected(undefined)
      trigger.current?.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', dismissOutside)
    document.addEventListener('keydown', dismissOnEscape)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside)
      document.removeEventListener('keydown', dismissOnEscape)
    }
  }, [selected])

  return <ol className="learning-path" aria-label="Уроки">
    {path.map(({ number, title, status, access, progress, checkpointId, subtitle, partOrder }, index) => {
      const stop = stops[index % stops.length]
      const nextStop = stops[(index + 1) % stops.length]
      const key = checkpointId ?? number
      const expanded = key === selected
      const completed = status === 'completed'
      const current = key === recommended
      const disabled = access === 'unpublished' || access === 'prerequisite_locked'
      const label = checkpointId ? [title, subtitle].filter(Boolean).join('. ') : `Урок ${number}. ${title}`
      const state = access === 'unpublished' ? 'Недоступен' : access === 'prerequisite_locked' ? 'Сначала завершите предыдущий обязательный этап' :
        access === 'premium_locked' ? 'Требуется Premium' : status === 'in_progress' ? `Пройдено ${progress}%. Продолжить` :
        completed ? 'Завершён. Открыть повторно' : 'Начать'
      const part = checkpointId ? (subtitle ?? 'Закрепление') : `Урок ${number}`
      const running = access === 'available' && status === 'in_progress'
      const action = access === 'premium_locked' ? 'Открыть Premium' : running ? 'Продолжить' : completed ? 'Открыть результат' : 'Начать'
      const symbol = completed ? 'check' : checkpointId ? 'star' : (lessonSymbols[number - 1] ?? 'star')

      return <li key={key} className="learning-path__lesson" data-status={status} data-access={access} data-stop={stop} data-current={current || undefined} data-expanded={expanded || undefined}>
        {index < path.length - 1 && <svg className="learning-path__connector" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={`M${stop} 0 L${nextStop} 100`} vectorEffect="non-scaling-stroke" />
        </svg>}
        <button type="button" className="learning-path__node" aria-label={`${label}. ${state}`} title={`${label}. ${state}`}
          aria-current={current ? 'step' : undefined} aria-expanded={disabled ? undefined : expanded}
          aria-controls={expanded ? popupId : undefined} disabled={disabled}
          ref={expanded ? trigger : undefined} onClick={() => setSelected(expanded ? undefined : key)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{symbols[symbol]}</svg>
          {status === 'in_progress' && progress > 0 && <span className="learning-path__progress" aria-hidden="true"><span style={{ width: `${progress}%` }} /></span>}
        </button>
        {expanded && <div ref={popup} id={popupId} className="learning-path__popup" role="group" aria-labelledby={`${popupId}-title`}>
          <p className="learning-path__popup-part">{part}{running && partOrder !== undefined && `, часть ${partOrder}`}</p>
          <h2 id={`${popupId}-title`}>{title}</h2>
          <button type="button" className="tactile-button tactile-button--wide learning-path__popup-action"
            onClick={() => {
              setSelected(undefined)
              onOpen(key, running)
            }}>{action}</button>
        </div>}
      </li>
    })}
  </ol>
}

export { PathScenery }
