import { useEffect, useState } from 'react'
import Experience from './components/Experience'
import Nav from './components/Nav'
import Hero from './components/Hero'
import CaseStudy from './components/CaseStudy'
import ProjectIndex from './components/ProjectIndex'
import SkillsPanel from './components/SkillsPanel'
import ExperiencePanel from './components/ExperiencePanel'
import PortraitCards from './components/PortraitCards'
import Contact from './components/Contact'
import Outline from './components/Outline'
import Enter from './components/Enter'
import Blackout from './components/Blackout'
import Sound from './components/Sound'
import { projects } from './data/projects'
import { sections } from './data/profile'
import { initScroll, glideTo, goTo, scroll, stopScroll, startScroll } from './lib/scroll'
import { startIntro, view } from './lib/light'
import { TOTAL, pAt, zAt, projectZ } from './lib/path'
import { audio } from './audio'

const real = projects.filter((p) => !p.placeholder)

export default function App() {
  const [entered, setEntered] = useState(false)
  const [selected, setSelected] = useState(null)
  const project = real.find((p) => p.id === selected) || null

  // Scrolling stays locked until the visitor clicks Enter
  useEffect(() => {
    const stopScrolling = initScroll()
    stopScroll()
    return () => stopScrolling()
  }, [])

  const enter = () => {
    setEntered(true)
    startScroll()
    startIntro()
    audio.start()
    // The loading dialog is going away: keyboard and screen-reader focus starts at the page
    setTimeout(() => document.getElementById('top')?.focus({ preventScroll: true }), 60)
  }

  // "Skip to contact": fly to the contact stop, then put focus in the form once it has appeared
  const skipToContact = (e) => {
    e.preventDefault()
    goTo(sections.find((s) => s.label === 'Contact').at)
    setTimeout(() => document.querySelector('.cf input')?.focus({ preventScroll: true }), 2100)
  }

  // The camera slides sideways so the project stays visible beside the panel
  useEffect(() => {
    view.t = project ? 1 : 0
  }, [project])

  // Open a project: fly the camera to it and show its case study
  const select = (id) => {
    const i = projects.findIndex((p) => p.id === id)
    if (i < 0) return
    const zt = projectZ(i) + 5.5
    const dz = Math.abs(zAt(scroll.progress) - zt)
    glideTo(pAt(zt), Math.min(3.2, Math.max(1.2, 0.8 + dz / 14)))
    const x = i % 2 === 0 ? -2.7 : 2.7
    view.x = Math.max(-3.4, Math.min(3.4, x + 1.6))
    setSelected(id)
    audio.panel()
  }

  const step = (dir) => {
    const i = real.findIndex((p) => p.id === selected)
    select(real[(i + dir + real.length) % real.length].id)
  }

  return (
    <>
      {/* The 3D scene is decoration; everything it shows is also in the page text */}
      <div className="stage" aria-hidden="true">
        <Experience onSelect={select} />
        <Blackout />
      </div>

      {entered && (
        <>
          <div id="top" tabIndex={-1} />
          <Nav onSkip={skipToContact} />
          <main id="main" tabIndex={-1}>
            <Hero />
            <ProjectIndex onSelect={select} hidden={!!project} />
            <Outline onSelect={select} />
            <SkillsPanel />
            <ExperiencePanel />
            <PortraitCards />
            <Contact />
          </main>
          <CaseStudy project={project} onClose={() => setSelected(null)} onStep={step} />

          <div className="scroll-hint" aria-hidden="true">
            <span>SCROLL</span>
            <i />
          </div>
        </>
      )}

      {/* This tall empty block gives the page its scroll length (grows with the hall) */}
      <div className="scroll-space" style={{ '--scroll-len': Math.round(TOTAL * 9.4) }} />

      <Sound />
      <Enter onEnter={enter} />
    </>
  )
}