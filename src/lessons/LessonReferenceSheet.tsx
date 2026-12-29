import { useId, useRef } from 'react'
import type { ReferenceContent } from './readerContent'
import { Icon } from '../Icon'
import { TheoryCard } from './TheoryCard'

export function LessonReferenceSheet({ references, onPlayPhrase }: {
  references: ReferenceContent[]; onPlayPhrase: (text: string, language?: 'et' | 'ru') => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  return <>
    <button type="button" className="reader-reference-trigger reader-reference-trigger--text" onClick={() => dialog.current?.showModal()}
      aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M8 16c0-3-4-3-4-9a8 7 0 0 1 16 0c0 6-4 6-4 9Z" fill="#ffb629"/>
        <path d="M10 15v-4L8 9m6 6v-4l2-2" stroke="white" strokeWidth="2" fill="none"/>
        <path d="M9 19h6m-5 3h4" stroke="currentColor" strokeLinecap="round" strokeWidth="2"/>
      </svg>Шпаргалка</button>
    <dialog ref={dialog} className="reader-reference-sheet" aria-labelledby={titleId}
      onKeyDown={(event) => { if (event.key === 'Escape') event.stopPropagation() }}>
      <div className="reader-reference-sheet__heading">
        <h2 id={titleId}>Шпаргалка</h2>
        <button type="button" autoFocus className="lesson-option reader-close" aria-label="Закрыть шпаргалку"
          onClick={() => dialog.current?.close()}><Icon name="close" /></button>
      </div>
      <div className="reader-reference-sheet__content">
        {references.map(({ id, title, panels }) => <div className="reader-reference-sheet__block" key={id}>
          {title !== 'SPIKKER — ШПАРГАЛКА' && <h3>{title}</h3>}
          {panels.map((panel, index) => <TheoryCard key={index} panel={panel} onPlayPhrase={onPlayPhrase} />)}
        </div>)}
      </div>
    </dialog>
  </>
}
