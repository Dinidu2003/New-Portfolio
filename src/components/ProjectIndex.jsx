import { useEffect, useRef } from 'react'
import { projects } from '../data/projects'
import { links } from '../data/profile'
import { scroll } from '../lib/scroll'
import { zAt, FIRST_Z, LAST_Z } from '../lib/path'

const real = projects.filter((p) => !p.placeholder)

export default function ProjectIndex({ onSelect, hidden }) {
  const ref = useRef()

  useEffect(() => {
    let id
    const loop = () => {
      const z = zAt(scroll.progress)
      if (ref.current) ref.current.classList.toggle('show', z < FIRST_Z + 6 && z > LAST_Z - 3)
      id = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <nav ref={ref} className={`pindex ${hidden ? 'gone' : ''}`} aria-label="Projects">
      <span>Projects</span>
      {real.map((p) => (
        <button key={p.id} onClick={() => onSelect(p.id)}>
          <b>{p.no}</b> {p.title}
        </button>
      ))}
      <a href={links.github} target="_blank" rel="noopener noreferrer">
        All repositories ↗<span className="sr-only"> (opens in a new tab)</span>
      </a>
    </nav>
  )
}