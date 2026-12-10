import { useEffect, useState } from 'react'
import { audio } from '../audio'

export default function SoundToggle() {
  const [on, setOn] = useState(audio.isOn())
  useEffect(() => audio.subscribe(setOn), [])

  return (
    <button
      className={`snd ${on ? 'on' : ''}`}
      onClick={() => audio.toggle()}
      aria-pressed={on}
      aria-label={on ? 'Turn sound off' : 'Turn sound on'}
      title={on ? 'Sound on (click to turn off)' : 'Sound off (click to turn on)'}
    >
      <i />
      <i />
      <i />
    </button>
  )
}