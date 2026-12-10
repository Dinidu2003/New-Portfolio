// Sound: plays real recordings from public/sounds/. A missing file is simply skipped.
const FILES = {
  ambient: '/sounds/ambient.mp3',
  hover: '/sounds/hover.mp3',
  click: '/sounds/click.mp3',
  type: '/sounds/type.mp3',
  thud: '/sounds/thud.mp3',
  whoosh: '/sounds/whoosh.mp3',
  slide: '/sounds/slide.mp3',
  flicker: '/sounds/flicker.mp3',
  send: '/sounds/send.mp3',
}

// How loud each sound is (0 to 1). Change these to rebalance the mix.
const VOL = {
  hover: 0.22,
  click: 0.38,
  type: 0.28,
  thud: 1,
  whoosh: 0.38,
  slide: 0.4,
  flicker: 0.45,
  send: 0.5,
}
const AMBIENT_VOL = 0.12
const MASTER_VOL = 0.75

// Softens the heavy sounds: treble cut (Hz), fade-in and fade-out (seconds), and a length limit
const SHAPE = {
  thud: { lp: 1800, attack: 0.004, release: 0.6, max: 2 },
  slide: { lp: 2000, attack: 0.18, release: 0.45, max: 1.5 },
  whoosh: { lp: 3500, attack: 0.25, release: 0.7, max: 2.6 },
  flicker: { attack: 0.01, release: 0.4, max: 2.6 },
  send: { attack: 0.01, release: 0.6, max: 2.2 },
}

const KEY = 'portfolio-sound'
const pref = () => {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}
const save = (v) => {
  try {
    localStorage.setItem(KEY, v ? 'on' : 'off')
  } catch {
    /* ignore */
  }
}

let ctx, master, ambGain, ambFilter, ambSrc
const buffers = {}
const lead = {} // seconds of silence at the start of each file
let loading = null
let enabled = false
let lastHover = 0
let lastType = 0
let lastThud = 0
const listeners = new Set()
const emit = () => listeners.forEach((f) => f(enabled))

// How much silence is at the start of a decoded sound
function leadSilence(buf) {
  const d = buf.getChannelData(0)
  const limit = Math.min(d.length, Math.floor(buf.sampleRate * 0.6))
  for (let i = 0; i < limit; i++) {
    if (Math.abs(d[i]) > 0.01) return Math.max(0, i / buf.sampleRate - 0.003)
  }
  return 0
}

// Creates the audio system and loads every file (safe to call more than once)
function preload() {
  if (loading) return loading
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })
  } catch {
    loading = Promise.resolve()
    return loading
  }
  master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)

  ambFilter = ctx.createBiquadFilter()
  ambFilter.type = 'lowpass'
  ambFilter.frequency.value = 1800
  ambGain = ctx.createGain()
  ambGain.gain.value = 0
  ambFilter.connect(ambGain).connect(master)

  loading = Promise.all(
    Object.entries(FILES).map(async ([name, url]) => {
      try {
        const res = await fetch(url)
        if (!res.ok) throw new Error(String(res.status))
        const buf = await ctx.decodeAudioData(await res.arrayBuffer())
        buffers[name] = buf
        lead[name] = name === 'ambient' ? 0 : leadSilence(buf)
      } catch {
        console.warn(`Sound file missing or unreadable: ${url}`)
      }
    })
  ).then(() => {
    if (enabled) startAmbient()
  })
  return loading
}

function startAmbient() {
  if (ambSrc || !buffers.ambient || !ctx) return
  ambSrc = ctx.createBufferSource()
  ambSrc.buffer = buffers.ambient
  ambSrc.loop = true
  ambSrc.connect(ambFilter)
  ambSrc.start()
  ambGain.gain.setTargetAtTime(AMBIENT_VOL, ctx.currentTime, 2)
}

function enable() {
  preload()
  if (!ctx) return
  ctx.resume()
  enabled = true
  save(true)
  master.gain.setTargetAtTime(MASTER_VOL, ctx.currentTime, 0.2)
  startAmbient()
  emit()
}

function disable() {
  enabled = false
  save(false)
  if (ctx) master.gain.setTargetAtTime(0, ctx.currentTime, 0.1)
  emit()
}

function play(name, vol = 1, rate = 1) {
  if (!enabled || !ctx || !buffers[name]) return
  const shape = SHAPE[name]
  const t = ctx.currentTime
  const level = (VOL[name] ?? 0.5) * vol

  const s = ctx.createBufferSource()
  s.buffer = buffers[name]
  s.playbackRate.value = rate

  const g = ctx.createGain()
  const attack = shape ? shape.attack : 0.002
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(level, t + attack)

  let node = s
  if (shape && shape.lp) {
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = shape.lp
    s.connect(f)
    node = f
  }
  node.connect(g).connect(master)

  const full = (buffers[name].duration - lead[name]) / rate
  const len = shape && shape.max ? Math.min(shape.max, full) : full
  if (shape && shape.release) {
    const rel = Math.min(shape.release, len * 0.6)
    g.gain.setValueAtTime(level, t + len - rel)
    g.gain.linearRampToValueAtTime(0.0001, t + len)
  }
  s.start(t, lead[name], len + 0.02)
}

// Called when the visitor presses Enter: starts sound (unless they muted it last time)
function start() {
  preload()
  if (!pref()) {
    emit()
    return
  }
  enable()
  setTimeout(() => play('flicker'), 450)
}

// 0 = the surface, 1 = deepest. The drone gets a little darker with depth.
function setDepth(l) {
  if (!ctx || !ambFilter) return
  ambFilter.frequency.setTargetAtTime(1800 - 1300 * l, ctx.currentTime, 1)
}

// Pause when the tab is hidden
document.addEventListener('visibilitychange', () => {
  if (!ctx) return
  if (document.hidden) ctx.suspend()
  else if (enabled) ctx.resume()
})

const none = () => {}

export const audio = {
  preload,
  start,
  enable,
  disable,
  toggle: () => (enabled ? disable() : enable()),
  isOn: () => enabled,
  subscribe: (fn) => {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  },
  setDepth,

  // interface sounds
  hover: () => {
    const n = performance.now()
    if (n - lastHover < 90) return
    lastHover = n
    play('hover')
  },
  click: () => play('click'),
  tick: () => play('click'),
  type: () => {
    const n = performance.now()
    if (n - lastType < 25) return
    lastType = n
    play('type', 0.9 + Math.random() * 0.2, 0.92 + Math.random() * 0.16)
  },

  // animation sounds (the names the scroll code already uses)
  thud: (s = 1) => {
    const n = performance.now()
    if (n - lastThud < 1200) return
    lastThud = n
    play('thud', Math.min(1, s))
  },
  whoosh: (dur, dir, vol = 1) => play('whoosh', vol * (dir === 'out' ? 0.8 : 1), dir === 'down' ? 0.85 : 1),
  slide: () => play('slide'),
  grind: () => play('slide', 1, 0.85),
  crackle: () => play('flicker'),
  panel: () => play('whoosh', 0.25, 1.2),
  paper: () => play('whoosh', 0.3, 1.1),
  chime: () => play('send'),

  // switched off to keep it calm (kept so older code doesn't break)
  lock: none,
  assemble: none,
  shatter: none,
  shimmer: none,
  swell: none,
  tube: none,
  intro: none,
  setWind: none,
}