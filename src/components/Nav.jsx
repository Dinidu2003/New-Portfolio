import { goTo } from '../lib/scroll'
import { sections } from '../data/profile'
import SoundToggle from './SoundToggle'

export default function Nav() {
  return (
    <header className="nav">
      <button className="logo" onClick={() => goTo(0)} aria-label="Back to top">
        DG
      </button>

      <nav className="nav-links" aria-label="Sections">
        {sections.map((s) => (
          <button key={s.label} onClick={() => goTo(s.at)}>
            {s.label}
          </button>
        ))}
      </nav>

      <SoundToggle />
    </header>
  )
}