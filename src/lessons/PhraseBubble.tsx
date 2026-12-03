type PhraseBubbleProps = {
  text: string
  language?: 'et' | 'ru'
  onPlayAudio?: (text: string) => void
} & (
  | { variant: 'study'; translation?: string; side?: 'left' | 'right' }
  | { variant: 'prompt'; plain?: boolean }
)

export function PhraseAudioButton({ text, onPlayAudio }: {
  text: string; onPlayAudio?: (text: string) => void
}) {
  return <>
    <button className="reader-phrase__audio" type="button" disabled={!onPlayAudio}
      aria-label={onPlayAudio ? `Прослушать: ${text}` : undefined}
      onClick={() => onPlayAudio?.(text)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z" />
        <path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span>{text}</span>
    </button>
    {!onPlayAudio && <span lang="ru" className="sr-only"> Озвучка недоступна</span>}
  </>
}

export function PhraseBubble(props: PhraseBubbleProps) {
  const { text, language, onPlayAudio } = props
  const content = <PhraseAudioButton text={text} onPlayAudio={onPlayAudio} />
  const study = props.variant === 'study'
  const Bubble = study ? 'article' : 'div'

  return <Bubble className="reader-phrase" data-side={study ? props.side : undefined} lang={study ? undefined : language}>
    <div className="reader-phrase__body">
      {study ? <>
        <h3 lang={language}>{content}</h3>
        {props.translation && <p lang="ru">{props.translation}</p>}
      </> : props.plain ? <span className="question-prompt__text">{text}</span> : content}
    </div>
  </Bubble>
}
