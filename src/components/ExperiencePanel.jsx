import { useEffect, useRef, useState } from 'react'
import { scroll } from '../lib/scroll'
import { pathAt, smooth, YSTEP, landingHoldDepth } from '../lib/path'
import { timeline } from '../data/experience'

const total = String(timeline.length).padStart(2, '0')
const d0 = landingHoldDepth(0)
const dN = landingHoldDepth(timeline.length - 1)

export default function ExperiencePanel() {
  const ref = useRef()
  const last = useRef(0)
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    let id
    const loop = () => {
      const { depth } = pathAt(scroll.progress)
      const v = smooth(d0 - 3.5, d0 - 1, depth) * (1 - smooth(dN + 4, dN + 9, depth))
      const i = Math.min(
        timeline.length - 1,
        Math.max(0, Math.round((depth - d0) / YSTEP))
      )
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

  const e = timeline[idx]

  return (
    <>
      <div className="sk-hud" ref={ref} aria-hidden="true">
        <b>Experience</b> {String(idx + 1).padStart(2, '0')} / {total} · {e.year}
      </div>

      {/* Full timeline for screen readers */}
      <ul className="sr-only" aria-label="Experience and education">
        {timeline.map((t, i) => (
          <li key={`${t.year}-${t.kicker}-${i}`}>
            {t.year}, {t.kicker}: {t.title}. {t.sub} {t.lines.join(' ')}
          </li>
        ))}
      </ul>
    </>
  )
}