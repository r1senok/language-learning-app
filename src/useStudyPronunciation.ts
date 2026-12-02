import { useCallback, useEffect, useRef, useState } from 'react'
import { createPronunciationPlayer, pronunciationUrl } from './domain/pronunciation'
import type { PlaybackState } from './domain/pronunciation'

const player = createPronunciationPlayer((url) => new Audio(url))
const messages: Record<PlaybackState, string> = {
  idle: '',
  loading: 'Загрузка аудио…',
  playing: 'Воспроизводится…',
  missing: 'Для этой фразы аудио пока недоступно.',
  error: 'Не удалось воспроизвести аудио. Проверьте подключение и попробуйте снова.',
}

export function useStudyPronunciation() {
  const [audioStatus, setStatus] = useState<PlaybackState>('idle')
  const cancel = useRef<() => void>(() => {})
  const stop = useCallback(() => {
    cancel.current()
    cancel.current = () => {}
    setStatus('idle')
  }, [])
  useEffect(() => () => cancel.current(), [])

  function pronounce(text: string, fallbackLanguage?: 'et' | 'ru', source?: 'device') {
    stop()
    const url = source === 'device' || fallbackLanguage === 'ru' ? undefined : pronunciationUrl(text, import.meta.env.VITE_SUPABASE_URL)
    if (!url && fallbackLanguage && window.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined') {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = fallbackLanguage === 'ru' ? 'ru-RU' : 'et-EE'
      utterance.onstart = () => setStatus('playing')
      utterance.onend = () => setStatus('idle')
      utterance.onerror = () => setStatus('error')
      cancel.current = () => {
        utterance.onstart = utterance.onend = utterance.onerror = null
        window.speechSynthesis.cancel()
      }
      setStatus('loading')
      window.speechSynthesis.speak(utterance)
      return
    }
    cancel.current = player.play(url, setStatus)
  }

  return { pronounce, speechMessage: messages[audioStatus], audioStatus, stop }
}
