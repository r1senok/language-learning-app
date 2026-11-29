export type SoundEvent = 'correct' | 'incorrect' | 'lessonComplete'

const notes: Record<SoundEvent, readonly (readonly [frequency: number, offset: number, duration: number])[]> = {
  correct: [[523.25, 0, .15], [659.25, .10, .22]],
  incorrect: [[392, 0, .17], [329.63, .11, .24]],
  lessonComplete: [[523.25, 0, .22], [659.25, .16, .23], [783.99, .34, .27], [1046.5, .56, .43]],
}

export const soundEffectsKey = 'takku-sound-effects'

export function createSoundFeedback({ createContext, visible, storage, onError }: {
  createContext: () => AudioContext | undefined
  visible: () => boolean
  storage: Pick<Storage, 'getItem' | 'setItem'>
  onError?: (event: SoundEvent, error: unknown) => void
}) {
  let enabled = true
  try { enabled = storage.getItem(soundEffectsKey) !== 'off' } catch { /* use the default */ }

  let context: AudioContext | undefined
  let generation = 0
  let active: OscillatorNode[] = []

  function stop() {
    generation++
    for (const oscillator of active) {
      try { oscillator.stop() } catch { /* the note already ended */ }
    }
    active = []
  }

  function setEnabled(value: boolean) {
    enabled = value
    if (!enabled) stop()
    try { storage.setItem(soundEffectsKey, value ? 'on' : 'off') } catch { /* retain the in-memory preference */ }
  }

  function play(event: SoundEvent) {
    if (!enabled || !visible()) return
    stop()
    const ticket = generation
    try {
      if (!context || context.state === 'closed') context = createContext()
      const audio = context
      if (!audio) throw new Error('Web Audio API is unavailable')

      const start = () => {
        if (ticket !== generation || !enabled || !visible()) return
        if (audio.state !== 'running') throw new Error(`AudioContext is ${audio.state}`)
        const at = audio.currentTime
        for (const [frequency, offset, duration] of notes[event]) {
          const oscillator = audio.createOscillator()
          const gain = audio.createGain()
          const begin = at + offset
          oscillator.type = 'sine'
          oscillator.frequency.value = frequency
          gain.gain.setValueAtTime(.001, begin)
          gain.gain.linearRampToValueAtTime(.24, begin + .02)
          gain.gain.linearRampToValueAtTime(.16, begin + duration * .55)
          gain.gain.exponentialRampToValueAtTime(.001, begin + duration)
          oscillator.connect(gain)
          gain.connect(audio.destination)
          oscillator.onended = () => {
            oscillator.disconnect()
            gain.disconnect()
            active = active.filter((node) => node !== oscillator)
          }
          oscillator.start(begin)
          active.push(oscillator)
          oscillator.stop(begin + duration)
        }
      }

      // Invoke resume directly from the submit gesture, including on iOS.
      if (audio.state === 'running') start()
      else void audio.resume().then(start).catch(reportFailure)
    } catch (error) {
      reportFailure(error)
    }

    function reportFailure(error: unknown) {
      if (ticket !== generation) return
      stop()
      onError?.(event, error)
    }
  }

  return { isEnabled: () => enabled, setEnabled, play, stop }
}

export const soundFeedback = createSoundFeedback({
  createContext: () => {
    const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    return Audio ? new Audio() : undefined
  },
  onError: (event, error) => console.warn(`[Takku] Sound effect failed: ${event}`, error),
  visible: () => typeof document !== 'undefined' && document.visibilityState === 'visible',
  storage: {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
  },
})

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') soundFeedback.stop()
  })
}
