import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { scroll, goTo } from '../lib/scroll'
import { pathAt, smooth, LOWER_END } from '../lib/path'
import { links, formKey } from '../data/profile'
import { fx } from '../lib/light'

const EMPTY = { name: '', email: '', message: '' }

export default function Contact() {
  const ref = useRef()
  const [form, setForm] = useState(EMPTY)
  const [status, setStatus] = useState('idle') // idle | sending | away | sent | error

  useEffect(() => {
    let id
    const loop = () => {
      const v = smooth(LOWER_END + 22, LOWER_END + 17, pathAt(scroll.progress).z)
      const el = ref.current
      if (el) {
        el.style.opacity = v
        el.style.visibility = v === 0 ? 'hidden' : 'visible'
        el.style.setProperty('--lift', `${(1 - v) * 36}px`)
      }
      id = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(id)
  }, [])

  // Phones: lift the form above the on-screen keyboard, and bring the focused field into view
  useEffect(() => {
    const vv = window.visualViewport
    const touch = window.matchMedia('(pointer: coarse)')
    if (!vv || !touch.matches) return
    const sync = () => {
      const covered = Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
      ref.current?.style.setProperty('--kb', `${Math.round(covered)}px`)
    }
    vv.addEventListener('resize', sync)
    vv.addEventListener('scroll', sync)
    return () => {
      vv.removeEventListener('resize', sync)
      vv.removeEventListener('scroll', sync)
    }
  }, [])

  const reveal = (e) => {
    if (!window.matchMedia('(pointer: coarse)').matches) return
    const el = e.target
    setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300)
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (status === 'sending' || status === 'away') return
    if (e.currentTarget.elements.botcheck.checked) return // spam trap
    setStatus('sending')
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: formKey,
          subject: `New message from ${form.name} (portfolio)`,
          from_name: 'Portfolio',
          name: form.name,
          email: form.email,
          message: form.message,
        }),
      })
      const data = await res.json()
      if (!data.success) {
        setStatus('error')
        return
      }
      setForm(EMPTY)
      gsap.killTweensOf(fx)
      fx.send = 0
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        fx.send = 1
        setStatus('sent')
      } else {
        // The paper rolls up and shoots toward the tube, then the canister rises
        setStatus('away')
        gsap.to(fx, { send: 1, duration: 2.6, ease: 'none' })
        setTimeout(() => setStatus('sent'), 1300)
      }
    } catch {
      setStatus('error')
    }
  }

  const err = status === 'error' ? 'cf-error' : undefined // the fields point at the error message

  const another = () => {
    gsap.killTweensOf(fx)
    fx.send = 0
    setStatus('idle')
  }

  return (
    <section className="cf" id="contact" ref={ref} aria-labelledby="contact-h">
      {/* Announces the progress of sending, once per change */}
      <p className="sr-only" role="status" aria-live="polite">
        {status === 'sending' ? 'Sending your message' : status === 'away' || status === 'sent' ? 'Message sent' : ''}
      </p>
      <div className="cf-left">
        <h2 className="sk-kicker" id="contact-h">Contact</h2>
        <h3 className="cf-title">Let's build something.</h3>
        <p className="cf-text">
          I'm looking for software engineering and QA roles, and I take on freelance
          projects. Send me a message and I'll reply as soon as I can.
        </p>
        <div className="cf-actions">
          <a className="btn solid" href={links.resume} download>Resume</a>
          <a className="btn" href={links.github} target="_blank" rel="noopener noreferrer">
            GitHub<span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a className="btn" href={links.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
        <p className="cf-foot">
          © 2026 Dinidu Galahitiyawa ·{' '}
          <button onClick={() => goTo(0)}>Back to top ↑</button>
        </p>
      </div>

      {status === 'sent' ? (
        <div className="cf-slip">
          <p className="cf-stamp">SENT</p>
          <h3>Thank you.</h3>
          <p>I've got your message and will reply soon.</p>
          <button className="cf-btn ghost" onClick={another}>Send another</button>
        </div>
      ) : (
        <form
          className={`cf-paper ${status === 'away' ? 'away' : ''}`}
          onSubmit={submit}
          onFocus={reveal}
          data-lenis-prevent
        >
          <p className="cf-head">
            TO: DINIDU GALAHITIYAWA
            <br />
            RE: A NEW MESSAGE
          </p>

          <label className="cf-line">
            <span>Name</span>
            <input required autoComplete="name" aria-describedby={err} value={form.name} onChange={set('name')} />
          </label>
          <label className="cf-line">
            <span>Email</span>
            <input required type="email" autoComplete="email" aria-describedby={err} value={form.email} onChange={set('email')} />
          </label>
          <label className="cf-line">
            <span>Message</span>
            <textarea required rows={4} aria-describedby={err} value={form.message} onChange={set('message')} />
          </label>

          {/* Hidden spam trap */}
          <input type="checkbox" name="botcheck" className="cf-bot" tabIndex={-1} autoComplete="off" aria-hidden="true" />

          <button className="cf-btn" type="submit" disabled={status === 'sending' || status === 'away'}>
            {status === 'sending' ? 'Sending…' : 'Send message'}
          </button>

          {status === 'error' && (
            <p className="cf-error" id="cf-error" role="alert">
              Couldn't send that. Please try again, or email {links.email}.
            </p>
          )}
        </form>
      )}
    </section>
  )
}