import { useEffect, useRef, useState } from 'react'
import { goTo, stopScroll, startScroll } from '../lib/scroll'
import { sections, links } from '../data/profile'
import SoundToggle from './SoundToggle'

// The menu replaces the section links on narrow screens (they are hidden below 700px)
const NARROW = '(max-width: 700px)'

export default function Nav({ onSkip }) {
  const [open, setOpen] = useState(false)
  const btn = useRef()
  const menu = useRef()

  const close = (returnFocus = true) => {
    setOpen(false)
    startScroll()
    if (returnFocus && btn.current) btn.current.focus()
  }

  const toggle = () => {
    if (open) return close()
    setOpen(true)
    stopScroll()
  }

  // Choose a section: unlock first (a locked page ignores goTo), then fly there
  const pick = (at) => {
    close()
    goTo(at)
  }

  useEffect(() => {
    if (!open) return
    const items = () => menu.current.querySelectorAll('button, a[href]')
    items()[0]?.focus()

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
        return
      }
      if (e.key !== 'Tab') return
      // Keep Tab inside the menu and the button that closes it
      const list = [btn.current, ...items()]
      const i = list.indexOf(document.activeElement)
      if (e.shiftKey && i <= 0) {
        e.preventDefault()
        list[list.length - 1].focus()
      } else if (!e.shiftKey && i === list.length - 1) {
        e.preventDefault()
        list[0].focus()
      }
    }

    // Growing past the narrow layout while the menu is open: close it and unlock the page
    const mq = window.matchMedia(NARROW)
    const onChange = () => {
      if (!mq.matches) close(false)
    }
    document.addEventListener('keydown', onKey)
    mq.addEventListener('change', onChange)
    return () => {
      document.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onChange)
    }
  }, [open])

  return (
    <>
      <header className="nav">
        <a className="skip" href="#contact" onClick={onSkip}>
          Skip to contact
        </a>
        <button className="logo" onClick={() => goTo(0)} aria-label="DG, back to top">
          DG
        </button>

        <nav className="nav-links" aria-label="Sections">
          {sections.map((s) => (
            <button key={s.label} onClick={() => goTo(s.at)}>
              {s.label}
            </button>
          ))}
        </nav>

        <div className="nav-end">
          <button
            ref={btn}
            className="menu-btn"
            onClick={toggle}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label="Menu"
          >
            <i />
            <i />
          </button>
          <SoundToggle />
        </div>
      </header>

      {open && (
        <div className="menu" id="site-menu" ref={menu} role="dialog" aria-modal="true" aria-label="Menu">
          <nav aria-label="Menu">
            <ul>
              {sections.map((s, i) => (
                <li key={s.label}>
                  <button className="menu-link" onClick={() => pick(s.at)}>
                    <b>{String(i + 1).padStart(2, '0')}</b>
                    {s.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <a className="btn solid" href={links.resume} download onClick={() => close(false)}>
            Resume
          </a>
          <a className="menu-plain" href="?plain=1">Plain version</a>{/* PLAIN-LINK: delete this line to remove the link */}
        </div>
      )}
    </>
  )
}
