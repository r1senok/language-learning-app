import { useState } from 'react'
import { soundFeedback } from './domain/soundFeedback'

export function SoundSettings() {
  const [enabled, setEnabled] = useState(soundFeedback.isEnabled)
  return <section className="profile-settings" aria-labelledby="profile-settings-title">
    <h2 id="profile-settings-title">Настройки</h2>
    <label>
      <span>Звуковые эффекты</span>
      <input type="checkbox" role="switch" checked={enabled} onChange={(event) => {
        const next = event.target.checked
        soundFeedback.setEnabled(next)
        setEnabled(next)
      }} />
    </label>
  </section>
}
