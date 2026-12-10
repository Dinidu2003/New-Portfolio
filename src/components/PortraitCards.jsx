import { useEffect, useLayoutEffect, useRef } from 'react'
import { scroll } from '../lib/scroll'
import { vp, useCards } from '../lib/viewport'
import { smooth, holdAt, landIdx, landingY } from '../lib/path'
import { stateOf } from './Gates'
import { skillGroups } from '../data/skills'
import { timeline } from '../data/experience'

// On tall narrow screens the skill lists and experience entries are HTML cards instead of
// lettering inside the 3D scene. They fade in and out on the same scroll moments as that
// lettering (Gates.jsx: stateOf().txt, Shaft.jsx: the plaque opacity and the lid sliding away).
// The sr-only lists in SkillsPanel / ExperiencePanel already cover screen readers, so these are hidden from them.

const Items = ({ items }) => (
  <ul>
    {items.map((it) => (
      <li key={it}>{it}</li>
    ))}
  </ul>
)

function Skill({ g, el }) {
  return (
    <article className="pc" ref={el} aria-hidden="true">
      <p className="pc-kick">Skills</p>
      <h3 className="pc-title">{g.title}</h3>
      {g.sections ? (
        <div className="pc-cols">
          {g.sections.map((s) => (
            <div key={s.title}>
              <h4>{s.title}</h4>
              <Items items={s.items} />
            </div>
          ))}
        </div>
      ) : (
        <Items items={g.items} />
      )}
    </article>
  )
}

function Entry({ e, el }) {
  return (
    <article className="pc pc-exp" ref={el} aria-hidden="true">
      <header>
        <b className="pc-year">{e.year}</b>
        <span className="pc-kick">{e.kicker}</span>
      </header>
      <i className="pc-bar" />
      <h3 className="pc-title">{e.title}</h3>
      {e.sub && <p className="pc-sub">{e.sub}</p>}
      {e.lines && e.lines.length > 0 && <Items items={e.lines} />}
    </article>
  )
}

export default function PortraitCards() {
  const on = useCards()
  const layer = useRef()
  const sk = useRef([])
  const ex = useRef([])

  // Shrinks each card's text (down to 10.5px) until it fits the free space
  useLayoutEffect(() => {
    if (!on) return
    let alive = true
    const fit = () => {
      const room = layer.current && layer.current.clientHeight
      if (!room) return
      for (const el of [...sk.current, ...ex.current]) {
        if (!el) continue
        let fs = 15
        el.style.setProperty('--fs', fs + 'px')
        while (fs > 10.5 && el.scrollHeight > room + 1) {
          fs -= 0.5
          el.style.setProperty('--fs', fs + 'px')
        }
      }
    }
    fit()
    if (document.fonts) document.fonts.ready.then(() => alive && fit())
    window.addEventListener('resize', fit)
    return () => {
      alive = false
      window.removeEventListener('resize', fit)
    }
  }, [on])

  useEffect(() => {
    if (!on) return
    let id
    const set = (el, o) => {
      if (!el) return
      el.style.opacity = o
      el.style.visibility = o < 0.01 ? 'hidden' : 'visible'
    }
    const loop = () => {
      const p = scroll.progress
      skillGroups.forEach((_, k) => set(sk.current[k], stateOf(k, p, vp.camZ).txt))
      timeline.forEach((_, j) => {
        const y = landingY(j)
        const near = smooth(10, 6.5, vp.camY - (y + 0.3)) // the plaque's own opacity
        const slide = smooth(0.5, 0.98, holdAt(landIdx(j), p)) // the lid carrying it away
        set(ex.current[j], near * (1 - smooth(0.05, 0.45, slide)))
      })
      id = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(id)
  }, [on])

  if (!on) return null
  return (
    <div className="pc-layer" ref={layer}>
      {skillGroups.map((g, k) => (
        <Skill key={g.id} g={g} el={(n) => (sk.current[k] = n)} />
      ))}
      {timeline.map((e, j) => (
        <Entry key={`${e.year}-${e.title}`} e={e} el={(n) => (ex.current[j] = n)} />
      ))}
    </div>
  )
}
