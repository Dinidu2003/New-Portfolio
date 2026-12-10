import { projects } from '../data/projects'
import { skillGroups } from '../data/skills'
import { timeline } from '../data/experience'

// The whole site as a plain document, for screen readers (visually hidden).
// Built from src/data only. The visible hero supplies the h1 (name and role); Contact has its own section.
// Links here are tabIndex -1: found with a screen reader's link list, but not extra invisible Tab stops.
const real = projects.filter((p) => !p.placeholder)

const List = ({ items }) => (
  <ul>
    {items.map((it, i) => (
      <li key={`${i}-${it}`}>{it}</li>
    ))}
  </ul>
)

export default function Outline({ onSelect }) {
  return (
    <div className="sr-only">
      <h2>Projects</h2>
      {real.map((p) => (
        <section key={p.id} aria-labelledby={`o-${p.id}`}>
          <h3 id={`o-${p.id}`}>
            {p.no}. {p.title}
          </h3>
          <p>
            {p.type}. {p.summary}
          </p>
          <p>Tech: {p.tech.join(', ')}.</p>
          <button tabIndex={-1} onClick={() => onSelect(p.id)}>
            Open the {p.title} case study
          </button>
          {p.links.map((l) => (
            <a key={l.label} tabIndex={-1} href={l.url} target="_blank" rel="noopener noreferrer">
              {p.title}: {l.label} (opens in a new tab)
            </a>
          ))}
        </section>
      ))}

      <h2>Skills</h2>
      {skillGroups.map((g) => (
        <section key={g.id} aria-labelledby={`o-${g.id}`}>
          <h3 id={`o-${g.id}`}>{g.title}</h3>
          {g.sections ? (
            g.sections.map((s) => (
              <div key={s.title}>
                <p>{s.title}</p>
                <List items={s.items} />
              </div>
            ))
          ) : (
            <List items={g.items} />
          )}
        </section>
      ))}

      <h2>Experience and education</h2>
      {timeline.map((e, i) => (
        <section key={`${e.year}-${i}`} aria-labelledby={`o-exp-${i}`}>
          <h3 id={`o-exp-${i}`}>
            {e.year}, {e.kicker}: {e.title}
          </h3>
          {e.sub && <p>{e.sub}</p>}
          {e.lines && e.lines.length > 0 && <List items={e.lines} />}
        </section>
      ))}
    </div>
  )
}
