import { useState } from 'react'
import '../plain.css'
import { profile, links, sections } from '../data/profile'
import { projects } from '../data/projects'
import { skillGroups } from '../data/skills'
import { timeline } from '../data/experience'
import { sendMessage } from '../lib/sendMessage'
import { leavePlain } from '../lib/plain'

// The plain version: the same content as the 3D site, as an ordinary page.
// No 3D, no sound, no scroll hijacking. Everything comes from src/data.

const real = (u) => !!u && !/YOUR[-_ ]/i.test(u) // links still holding the "YOUR-USERNAME" placeholder are not shown
const idOf = (label) => label.toLowerCase()

function Ext({ href, children, className }) {
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

function Project({ p }) {
  return (
    <article className="pl-card">
      {p.image && (
        <img className="pl-shot" src={p.image} alt={`${p.title} screenshot`} width="1600" height="1000" loading="lazy" decoding="async" />
      )}
      <div className="pl-card-body">
        <p className="pl-kicker">
          Project {p.no} · {p.type}
        </p>
        <h3>{p.title}</h3>
        <p className="pl-summary">{p.summary}</p>
        {p.tech?.length > 0 && (
          <ul className="pl-tags" aria-label={`Tech used in ${p.title}`}>
            {p.tech.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
        {p.links?.length > 0 && (
          <p className="pl-links">
            {p.links.map((l) => (
              <Ext key={l.url} className="btn" href={l.url}>
                {l.label}
              </Ext>
            ))}
          </p>
        )}
        {(p.problem || p.built?.length || p.testing?.length) && (
          <details className="pl-more">
            <summary>
              Read more<span className="sr-only"> about {p.title}</span>
            </summary>
            {p.problem && (
              <>
                <h4>The problem</h4>
                <p>{p.problem}</p>
              </>
            )}
            {p.built?.length > 0 && (
              <>
                <h4>What I built</h4>
                <ul>
                  {p.built.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </>
            )}
            {p.layers?.length > 0 && (
              <>
                <h4>Architecture</h4>
                <dl>
                  {p.layers.map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
            {p.testing?.length > 0 && (
              <>
                <h4>Testing &amp; validation</h4>
                <ul>
                  {p.testing.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </>
            )}
          </details>
        )}
      </div>
    </article>
  )
}

function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (status === 'sending') return
    if (e.currentTarget.elements.botcheck.checked) return // spam trap
    setStatus('sending')
    const ok = await sendMessage(form)
    if (ok) setForm({ name: '', email: '', message: '' })
    setStatus(ok ? 'sent' : 'error')
  }

  const err = status === 'error' ? 'pl-error' : undefined
  return (
    <form className="pl-form" onSubmit={submit}>
      <p className="sr-only" role="status" aria-live="polite">
        {status === 'sending' ? 'Sending your message' : status === 'sent' ? 'Message sent' : ''}
      </p>
      <label>
        <span>Name</span>
        <input required autoComplete="name" aria-describedby={err} value={form.name} onChange={set('name')} />
      </label>
      <label>
        <span>Email</span>
        <input required type="email" autoComplete="email" aria-describedby={err} value={form.email} onChange={set('email')} />
      </label>
      <label>
        <span>Message</span>
        <textarea required rows={5} aria-describedby={err} value={form.message} onChange={set('message')} />
      </label>
      <input type="checkbox" name="botcheck" className="pl-bot" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="btn solid" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Sending…' : 'Send message'}
      </button>
      {status === 'sent' && <p className="pl-ok">Thank you. I've got your message and will reply soon.</p>}
      {status === 'error' && (
        <p className="pl-error" id="pl-error" role="alert">
          Couldn't send that. Please try again, or email {links.email}.
        </p>
      )}
    </form>
  )
}

export default function PlainPage({ canReturn = true }) {
  const [first, ...rest] = profile.name
  const shown = projects.filter((p) => !p.placeholder)

  return (
    <div className="pl">
      <a className="skip" href="#pl-main">
        Skip to content
      </a>

      <header className="pl-head">
        <span className="pl-mark" aria-hidden="true">DG</span>
        <nav aria-label="Sections">
          <ul>
            {sections.map((s) => (
              <li key={s.label}>
                <a href={`#${idOf(s.label)}`}>{s.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main id="pl-main" tabIndex={-1}>
        <section className="pl-hero" aria-labelledby="pl-name">
          <p className="pl-role">{profile.role}</p>
          <h1 id="pl-name">
            {first} <span>{rest.join(' ')}</span>
          </h1>
          <p className="pl-intro">{profile.intro}</p>
          <p className="pl-links">
            <a className="btn solid" href={links.resume} download>
              Resume
            </a>
            {real(links.github) && (
              <Ext className="btn" href={links.github}>
                GitHub
              </Ext>
            )}
            {real(links.linkedin) && (
              <Ext className="btn" href={links.linkedin}>
                LinkedIn
              </Ext>
            )}
          </p>
        </section>

        <section id="projects" aria-labelledby="pl-projects">
          <h2 id="pl-projects">Projects</h2>
          <div className="pl-cards">
            {shown.map((p) => (
              <Project key={p.id} p={p} />
            ))}
          </div>
        </section>

        <section id="skills" aria-labelledby="pl-skills">
          <h2 id="pl-skills">Skills</h2>
          <div className="pl-skills">
            {skillGroups.map((g) => (
              <div key={g.id} className="pl-group">
                <h3>
                  <b>{g.no}</b> {g.title}
                </h3>
                {g.sections ? (
                  g.sections.map((s) => (
                    <div key={s.title}>
                      <h4>{s.title}</h4>
                      <ul className="pl-tags">
                        {s.items.map((i) => (
                          <li key={i}>{i}</li>
                        ))}
                      </ul>
                    </div>
                  ))
                ) : (
                  <ul className="pl-tags">
                    {g.items.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>

        <section id="experience" aria-labelledby="pl-exp">
          <h2 id="pl-exp">Experience and education</h2>
          <ol className="pl-timeline">
            {timeline.map((t) => (
              <li key={t.year + t.title}>
                <p className="pl-year">
                  <b>{t.year}</b> {t.kicker}
                </p>
                <h3>{t.title}</h3>
                <p className="pl-sub">{t.sub}</p>
                <ul>
                  {t.lines.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        <section id="contact" aria-labelledby="pl-contact">
          <h2 id="pl-contact">Contact</h2>
          <p className="pl-links">
            <a className="btn solid" href={links.resume} download>
              Resume
            </a>
            {real(links.github) && (
              <Ext className="btn" href={links.github}>
                GitHub
              </Ext>
            )}
            {real(links.linkedin) && (
              <Ext className="btn" href={links.linkedin}>
                LinkedIn
              </Ext>
            )}
          </p>
          <ContactForm />
        </section>
      </main>

      <footer className="pl-foot">
        <p>© {new Date().getFullYear()} {profile.name.join(' ')}</p>
        {canReturn && (
          <a href="/" onClick={(e) => { e.preventDefault(); leavePlain() }}>
            View the 3D experience
          </a>
        )}
        <a href="#top-of-page" onClick={(e) => { e.preventDefault(); window.scrollTo(0, 0) }}>
          Back to top
        </a>
      </footer>
    </div>
  )
}
