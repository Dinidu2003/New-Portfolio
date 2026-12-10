import { useEffect, useRef, useState } from 'react'
import { scroll } from '../lib/scroll'
import { zAt, rollAt, gateAt } from '../lib/path'
import { skillGroups } from '../data/skills'

export default function SkillsPanel() {
  const ref = useRef()
  const last = useRef(0)
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    let id
    const loop = () => {
      const p = scroll.progress
      const v = Math.min(1, Math.max(0, (rollAt(zAt(p)) - 0.7) / 0.3))
      const i = gateAt(p)
      if (i !== last.current) {
        last.current = i
        setIdx(i)
      }
      const el = ref.current
      if (el) {
        el.style.opacity = v
        el.style.visibility = v === 0 ? 'hidden' : 'visible'
      }
      id = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(id)
  }, [])

  const g = skillGroups[idx]

  return (
    <>
      <div className="sk-hud" ref={ref} aria-hidden="true">
        <b>Skills</b> · {g.title}
      </div>

      {/* Full list for screen readers */}
      <ul className="sr-only" aria-label="Skills">
        {skillGroups.map((grp) => (
          <li key={grp.id}>
            {grp.title}: {grp.items.join(', ')}
          </li>
        ))}
      </ul>
    </>
  )
}