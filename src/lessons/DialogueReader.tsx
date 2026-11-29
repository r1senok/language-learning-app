import { PhraseBubble } from './PhraseBubble'
import type { DialogueTurn } from './readerContent'

export function DialogueReader({ dialogues, onPlayPhrase }: {
  dialogues: DialogueTurn[][]
  onPlayPhrase?: (text: string, language: DialogueTurn['language']) => void
}) {
  return <div className="reader-dialogue-group">
    {dialogues.map((turns, index) => <section key={index}>
      <h3 className="lesson-accent-heading">Диалог {index + 1}</h3>
      <ol className="reader-dialogue">
        {turns.map(({ speaker, text, language }, line) => {
          const side = speaker === turns[0].speaker ? 'left' : 'right'
          return <li key={line} data-side={side}>
            <p className="reader-dialogue__speaker">{speaker}</p>
            <PhraseBubble variant="study" text={text} language={language} side={side}
              onPlayAudio={onPlayPhrase && ((phrase) => onPlayPhrase(phrase, language))} />
          </li>
        })}
      </ol>
    </section>)}
  </div>
}
