import { useState } from 'react'
import type { CSSProperties } from 'react'
import { Coast, Deck, Glyph, Pines } from '../CourseArt'
import { learningPath } from './learningPath'
import type { PathLesson } from './learningPath'
import type { Word } from '../types'

const symbols = {
  flag: <path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0" />,
  heart: <path d="M12 21 3.8 13C-2 6 7 0 12 6 17 0 26 6 20.2 13Z"/>,
  voice: <path d="M4 10q8-1 14-6v15q-6-5-14-5ZM6 15l2 5h3l-1-5M21 10v3"/>,
  chat: <path d="M4 16A9 8 0 1 1 11 20L4 22Z M7 11h.2m4.5 0h.2m4.5 0h.2" fill="none"/>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2" stroke="var(--node)" fill="none"/></>,
}
const lessonSymbols = ['flag', 'heart', 'voice', 'chat', 'clock'] as const
const stops = [32, 54, 39, 20] as const
type Node = ReturnType<typeof learningPath>[number]
type Open = (key: number | string, resume: boolean) => void

function titleFor(node: PathLesson) {
  return node.checkpointId ? node.title.startsWith('Закрепление') ? node.title : node.subtitle ?? node.title : node.title
}

function CourseCover({ node, onOpen }: { node?: Node; onOpen: Open }) {
  const part = node?.started && node.partOrder
  return <div className="course-cover">
    <Coast />
    <div className="cover-copy" data-long={node && titleFor(node).length > 9 || undefined}>
      <p className="cover-kicker">{node ? <>
        {node.checkpointId ? 'Практика' : `Урок ${node.number}`}
        <span />{part ? `Часть ${part} из ${node.totalParts}` : `${node.totalParts} ${partsLabel(node.totalParts ?? 0)}`}
      </> : 'Эстонский язык • A1'}</p>
      <h1 id="lessons-heading">{node ? titleFor(node) : 'Курс пройден!'}</h1>
      {node && <button className="cover-cta" data-open-lesson="cover" onClick={() => onOpen(node.checkpointId ?? node.number, node.started)}>
        <Glyph name="play"/>{node.started ? 'Продолжить' : node.checkpointId ? 'Начать' : 'Начать урок'}
      </button>}
    </div>
  </div>
}

const partsLabel = (n: number) => n % 100 >= 11 && n % 100 <= 14 ? 'частей'
  : n % 10 === 1 ? 'часть' : [2, 3, 4].includes(n % 10) ? 'части' : 'частей'

function PathStop({ node, current, onOpen, index, last }: {
  node: Node; current: boolean; onOpen: Open; index: number; last: boolean
}) {
  const { number, status, access, progress, checkpointId, started } = node
  const completed = status === 'completed'
  const stop = stops[index % stops.length]
  const next = stops[(index + 1) % stops.length]
  const key = checkpointId ?? number
  const state = access === 'prerequisite_locked' ? 'Пройди предыдущий этап' : access === 'premium_locked' ? 'Premium' :
    started ? `Часть ${node.partOrder ?? 1} · ${progress}%` : completed ? 'Пройдено' : undefined
  const name = titleFor(node)
  const label = checkpointId ? name : `Урок ${number}. ${name}`
  const symbol = lessonSymbols[(number - 1) % lessonSymbols.length]
  return <li className="path-stop" data-stop={stop} style={{ '--stop': stop + '%' } as CSSProperties} data-current={current || undefined}
    data-tone={completed ? 'complete' : checkpointId ? 'gold' : symbol} data-locked={access !== 'available' || undefined}>
    {!last && <svg className="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={`M${stop} 0 C${stop} 54 ${next} 46 ${next} 100`} vectorEffect="non-scaling-stroke" />
    </svg>}
    {index % 4 === 1 && <Pines />}
    {index % 4 === 3 && <svg className="plane" viewBox="0 0 120 90" fill="none" aria-hidden="true">
      <path d="M3 75c44 13 68-30 47-31s-4 47 40-1" stroke="#acd8f2" strokeWidth="3" strokeDasharray="4 7" strokeLinecap="round"/>
      <path d="M46 24 114 4 96 53 73 35z" fill="#98d7fb"/><path d="m73 35 41-31-32 37-8 12z" fill="#58b8f4"/>
    </svg>}
    <button className="stop-button" data-open-lesson={key} aria-label={`${label}. ${state ?? 'Начать'}`} aria-current={current ? 'step' : undefined}
      disabled={access === 'prerequisite_locked'} onClick={() => onOpen(key, false)}>
      <span className="stop-tile">
        {started && progress > 0 && <svg className="stop-ring" viewBox="0 0 100 100" fill="none" strokeWidth="5" aria-hidden="true">
          <circle cx="50" cy="50" r="46" stroke="#e4eef6"/>
          <circle cx="50" cy="50" r="46" pathLength="100" stroke="var(--node)" strokeLinecap="round" strokeDasharray={`${progress} 100`}/>
        </svg>}
        {completed ? <Glyph name="done"/> : checkpointId ? <Glyph name="trophy"/> :
          <svg viewBox="0 0 24 24" stroke="currentColor" fill="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{symbols[symbol]}</svg>}
      </span>
      <span className="stop-copy">
        <small>{checkpointId ? 'Практика' : `Урок ${number}`}</small>
        <b>{name}</b>
        {state && <span>{state}</span>}
      </span>
      <Glyph name="next"/>
    </button>
  </li>
}

export function CourseStats({ lessons }: { lessons: readonly PathLesson[] }) {
  const count = (review: boolean) => lessons.filter(item => Boolean(item.checkpointId) === review && item.access !== 'unpublished')
  const done = (nodes: PathLesson[]) => nodes.filter(node => node.completed).length
  const units = count(false)
  const checks = count(true)
  const total = units.length + checks.length
  const earned = [...units, ...checks].reduce((sum, node) => sum + (node.completed ? 100 : node.progress), 0)
  const percent = total ? Math.floor(earned / total) : 0
  return <section className="course-stats">
    <h2>Мой прогресс</h2>
    <div className="stats-body">
      <div className="course-ring" role="progressbar" aria-valuenow={percent} aria-label="Прогресс курса">
        <svg viewBox="0 0 100 100" fill="none" strokeWidth="10" aria-hidden="true">
          <circle cx="50" cy="50" r="44" stroke="#eaf1f7"/>
          {percent > 0 && <circle cx="50" cy="50" r="44" pathLength="100" stroke="currentColor" strokeLinecap="round" strokeDasharray={`${percent} 100`}/>}
        </svg>
        <b>{percent}%</b>
      </div>
      <dl>
        <div><dt><Glyph name="words"/>Уроки</dt><dd>{done(units)} <span>/ {units.length}</span></dd></div>
        <div><dt><Glyph name="trophy"/>Закрепления</dt><dd>{done(checks)} <span>/ {checks.length}</span></dd></div>
      </dl>
    </div>
  </section>
}

function DayWord({ words, studyWord }: { words: Word[]; studyWord: (id: string) => boolean }) {
  const now = new Date()
  const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000
  const candidates = words.filter(w => w.catalogId && !w.personalId && w.estonian.length < 16)
    .sort((a, b) => a.catalogId!.localeCompare(b.catalogId!))
  const word = candidates[day % candidates.length]
  if (!word) return null
  return <section className="day-word">
    <Deck />
    <h2>Слово дня</h2>
    <p lang="et">{word.estonian}</p>
    <span>{word.russian}</span>
    <button disabled={word.progress > 0} onClick={() => studyWord(word.catalogId!)}>
      <Glyph name={word.progress ? 'done' : 'plus'}/>
      {word.progress === 3 ? 'Выучено' : word.progress ? 'В изучении' : 'Добавить в изучение'}
    </button>
  </section>
}

export function LearningPath({ lessons, recommended, onOpen, words, studyWord }: {
  lessons: readonly PathLesson[]; recommended?: number | string; onOpen: Open
  words: Word[]; studyWord: (id: string) => boolean
}) {
  const path = learningPath(lessons).filter(node => node.access !== 'unpublished')
  const [list, setList] = useState(() => {
    try { return localStorage.getItem('takku-course-view') === 'list' } catch { return false }
  })
  const current = path.find(node => (node.checkpointId ?? node.number) === recommended) ??
    path.find(node => node.access === 'available' && !node.completed)
  return <>
    <CourseCover node={current} onOpen={onOpen} />
    <div className="course-layout">
      <section className="course-route">
        <div className="course-route__header">
          <h2>Программа курса</h2>
          <div className="view-switch" role="group" aria-label="Вид программы">
            {(['route', 'list'] as const).map(icon =>
              <button key={icon} type="button" aria-pressed={list === (icon === 'list')}
                aria-label={icon === 'list' ? 'Список' : 'Карта'} onClick={() => {
                  setList(icon === 'list')
                  try { localStorage.setItem('takku-course-view', icon) } catch { /* Optional preference */ }
                }}><Glyph name={icon}/></button>)}
          </div>
        </div>
        <ol className={list ? 'course-list' : 'course-map'} key={String(list)} aria-label="Уроки">
          {path.map((node, index) => <PathStop key={node.checkpointId ?? node.number} node={node}
            index={index} last={index === path.length - 1} current={node === current} onOpen={onOpen}/>)}
        </ol>
      </section>
      <aside className="course-side">
        <CourseStats lessons={path}/>
        <DayWord words={words} studyWord={studyWord}/>
      </aside>
    </div>
  </>
}
