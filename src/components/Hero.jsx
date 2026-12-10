import { useEffect, useRef } from 'react'
import { profile, links } from '../data/profile'
import { scroll, goTo } from '../lib/scroll'
import { motion } from '../lib/motion'
import { pAt, FIRST_Z, zAt, START_Z } from '../lib/path'

export default function Hero() {
  const ref = useRef()

  // Fade and lift the intro as the visitor scrolls away from the top
  useEffect(() => {
    let id
    const loop = () => {
      const p = scroll.progress
      const o = Math.max(0, 1 - (START_Z - zAt(p)) / 5)
      const el = ref.current
      if (el) {
        el.style.opacity = o
        el.style.transform = motion.reduced ? 'none' : `translateY(${-(1 - o) * 160}px)` // reduced motion: fade only
        el.style.visibility = o === 0 ? 'hidden' : 'visible'
      }
      id = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <section className="hero" ref={ref} aria-label="Introduction">
      <p className="hero-role">{profile.role}</p>

      <h1>
        {profile.name.map((part, i) => (
          <span className="line" key={part}>
            <span style={{ animationDelay: `${1.4 + i * 0.15}s` }}>{part}</span>{' '}
          </span>
        ))}
      </h1>

      <p className="hero-intro">{profile.intro}</p>

      <div className="hero-actions">
        <button className="btn solid" onClick={() => goTo(pAt(FIRST_Z + 6))}>View projects</button>
        <a className="btn" href={links.resume} download>Resume</a>
      </div>
    </section>
  )
}