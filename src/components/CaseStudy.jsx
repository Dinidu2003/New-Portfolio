import { useEffect } from 'react'
import { stopScroll, startScroll } from '../lib/scroll'

const POLY = [
  'polygon(0 10%, 94% 0, 100% 86%, 7% 100%)',
  'polygon(6% 0, 100% 12%, 93% 100%, 0 88%)',
  'polygon(0 0, 100% 8%, 96% 100%, 5% 90%)',
]
const ROW = 92 // vertical spacing between shards, in px

// Architecture shown as floating shards joined by red lines
function ShardMap({ layers }) {
  const n = layers.length
  const H = (n - 1) * ROW + 84
  const left = (i) => (i % 2 === 0 ? 2 : 46) // percent
  const cx = (i) => left(i) + 26
  const cy = (i) => ((i * ROW + 42) / H) * 100

  return (
    <div className="cs-shards" style={{ height: H }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {layers.slice(1).map((_, i) => (
          <line
            key={i}
            x1={cx(i)}
            y1={cy(i)}
            x2={cx(i + 1)}
            y2={cy(i + 1)}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <ol>
        {layers.map(([name, detail], i) => (
          <li
            key={name}
            style={{
              left: `${left(i)}%`,
              top: i * ROW,
              clipPath: POLY[i % 3],
              animationDelay: `${-i * 1.3}s`,
            }}
          >
            <b>{name}</b>
            <span>{detail}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function DetailList({ items }) {
  return (
    <ul className="cs-list">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  )
}

export default function CaseStudy({ project, onClose, onStep }) {
  const open = !!project

  // Freeze the page scroll while a case study is open
  useEffect(() => {
    if (!open) return
    stopScroll()
    return () => startScroll()
  }, [open])

  // Esc closes; arrow keys step between projects
  useEffect(() => {
    if (!project) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onStep(1)
      if (e.key === 'ArrowLeft') onStep(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [project])

  if (!project) return null
  const p = project

  return (
    <div className="cs-wrap" onClick={onClose}>
      <aside
        key={p.id}
        className="cs"
        data-lenis-prevent
        role="dialog"
        aria-modal="true"
        aria-label={`${p.title} case study`}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="cs-close" onClick={onClose} aria-label="Close">✕</button>

        <p className="cs-kicker">Project {p.no} · {p.type}</p>
        <h2>{p.title}</h2>
        <p className="cs-summary">{p.summary}</p>

        {p.image && (
          <img
            className="cs-img"
            src={p.image}
            alt={`${p.title} screenshot`}
            onError={(e) => { e.currentTarget.style.display = 'none' }}
          />
        )}

        <section><h3>The problem</h3><p>{p.problem}</p></section>
        <section><h3>What I built</h3><DetailList items={p.built} /></section>
        <section>
          <h3>Tech used</h3>
          <div className="cs-tags">
            {p.tech.map((t) => <span key={t}>{t}</span>)}
          </div>
        </section>
        {p.layers && (
          <section>
            <h3>Architecture</h3>
            <ShardMap layers={p.layers} />
          </section>
        )}
        <section><h3>Testing &amp; validation</h3><DetailList items={p.testing} /></section>

        {p.links.length > 0 && (
          <div className="cs-links">
            {p.links.map((l) => (
              <a className="btn solid" key={l.label} href={l.url} target="_blank" rel="noreferrer">
                {l.label} ↗
              </a>
            ))}
          </div>
        )}

        <div className="cs-step">
          <button className="btn" onClick={() => onStep(-1)}>← Previous</button>
          <button className="btn" onClick={() => onStep(1)}>Next →</button>
        </div>
      </aside>
    </div>
  )
}