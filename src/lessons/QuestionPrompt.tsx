import { Avatar } from '../CourseArt'
import { PhraseBubble } from './PhraseBubble'

export function QuestionPrompt({ text, language, characterSrc, onPlayAudio, plain = false }: {
  text: string; language?: 'et' | 'ru'; characterSrc?: string; onPlayAudio?: (text: string) => void; plain?: boolean
}) {
  return <div className="question-prompt">
    {characterSrc ? <img className="question-prompt__character" src={characterSrc} alt="" /> : <Avatar/>}
    <PhraseBubble variant="prompt" text={text} language={language} plain={plain} onPlayAudio={onPlayAudio} />
  </div>
}
