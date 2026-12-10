import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { projects } from '../data/projects'
import { smooth, FIRST_Z, SPACING } from '../lib/path'
import { audio } from '../audio'

const FONT = '"Inter Variable", "Segoe UI", sans-serif'
const CW = 1600
const CH = 1000
const LW = 3.2 // card width in the 3D world
const LH = 2 // card height
const FRONT_Y = 1.6 // height of the card's centre
const COLS = 9 // grid the shards are cut from
const ROWS = 6

const IDLE = 0.82 // card brightness at rest
const HOT = 1.08 // card brightness on hover

const spotFor = (i) => {
  const left = i % 2 === 0
  return { x: left ? -2.7 : 2.7, z: FIRST_Z - i * SPACING, ry: left ? 0.4 : -0.4 }
}

/* ---------- Textures ---------- */

function makeCanvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

function newTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// Draws, and redraws once the Inter font has loaded
function makeTex(w, h, draw) {
  const c = makeCanvas(w, h)
  const g = c.getContext('2d')
  draw(g)
  const t = newTexture(c)
  if (document.fonts) {
    document.fonts.ready.then(() => {
      g.clearRect(0, 0, w, h)
      draw(g)
      t.needsUpdate = true
    })
  }
  return t
}

// The concrete picture is loaded once and shared by every card
let concImg = null
const concWaiting = []
function loadConcrete(cb) {
  if (concImg) return cb(concImg)
  concWaiting.push(cb)
  if (concWaiting.length === 1) {
    const im = new Image()
    im.onload = () => {
      concImg = im
      concWaiting.splice(0).forEach((f) => f(im))
    }
    im.src = '/textures/concrete_diff.jpg'
  }
}

/* ---------- Sample screenshots (shown only while a real photo file is missing) ---------- */
// To stop using a sample: add the real image to public/projects/, or delete its line here.
const DEMO = {
  glimmer22k: { bg: '#f3ede2', ink: '#2b2418', accent: '#c49a45', hero: ['#eadcc2', '#c9a76a'] },
  ocyana: { bg: '#0c2a3f', ink: '#e8f1f5', accent: '#35b3b0', hero: ['#10506f', '#0a2538'] },
  'ember-routes': { bg: '#1a0f0c', ink: '#fbeee6', accent: '#ff7a3d', hero: ['#5a2414', '#1a0f0c'] },
}

function demoPhoto(id) {
  const t = DEMO[id]
  const c = makeCanvas(CW, CH)
  const g = c.getContext('2d')
  g.fillStyle = t.bg
  g.fillRect(0, 0, CW, CH)

  // Top bar
  g.fillStyle = t.ink
  g.globalAlpha = 0.9
  g.beginPath()
  g.arc(100, 72, 24, 0, Math.PI * 2)
  g.fill()
  g.globalAlpha = 0.45
  for (let k = 0; k < 5; k++) g.fillRect(880 + k * 130, 64, 90, 16)
  g.globalAlpha = 1

  // Hero block
  const gr = g.createLinearGradient(0, 130, CW, 580)
  gr.addColorStop(0, t.hero[0])
  gr.addColorStop(1, t.hero[1])
  g.fillStyle = gr
  g.fillRect(60, 130, CW - 120, 440)

  g.fillStyle = t.ink
  g.fillRect(130, 240, 660, 58)
  g.fillRect(130, 320, 520, 58)
  g.globalAlpha = 0.5
  g.fillRect(130, 412, 480, 18)
  g.fillRect(130, 446, 390, 18)
  g.globalAlpha = 1
  g.fillStyle = t.accent
  g.fillRect(130, 494, 210, 54)

  const rg = g.createRadialGradient(1170, 350, 10, 1170, 350, 210)
  rg.addColorStop(0, t.accent)
  rg.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = rg
  g.beginPath()
  g.arc(1170, 350, 210, 0, Math.PI * 2)
  g.fill()

  // Card row
  const w = (CW - 120 - 60) / 3
  for (let k = 0; k < 3; k++) {
    const x = 60 + k * (w + 30)
    g.fillStyle = t.ink
    g.globalAlpha = 0.07
    g.fillRect(x, 610, w, 420)
    g.globalAlpha = 1
    const cg = g.createLinearGradient(x, 630, x + w, 800)
    cg.addColorStop(0, t.hero[0])
    cg.addColorStop(1, t.hero[1])
    g.fillStyle = cg
    g.fillRect(x + 18, 628, w - 36, 190)
    g.fillStyle = t.ink
    g.globalAlpha = 0.55
    g.fillRect(x + 18, 842, w * 0.6, 18)
    g.fillRect(x + 18, 874, w * 0.35, 18)
    g.globalAlpha = 1
  }
  return c
}

// The card: the photo if there is one, otherwise a dark concrete slab
function drawCard(canvas, p, img, conc) {
  const g = canvas.getContext('2d')
  const ph = !!p.placeholder
  g.clearRect(0, 0, CW, CH)
  g.fillStyle = '#17181d'
  g.fillRect(0, 0, CW, CH)

  if (img) {
    const s = Math.max(CW / img.width, CH / img.height)
    const w = img.width * s
    const h = img.height * s
    g.drawImage(img, (CW - w) / 2, (CH - h) / 2, w, h)
    const grad = g.createLinearGradient(0, CH * 0.45, 0, CH)
    grad.addColorStop(0, 'rgba(8,8,10,0)')
    grad.addColorStop(1, 'rgba(8,8,10,0.95)')
    g.fillStyle = grad
    g.fillRect(0, CH * 0.45, CW, CH * 0.55)
  } else {
    if (conc) {
      const s = Math.max(CW / conc.width, CH / conc.height)
      g.drawImage(conc, 0, 0, conc.width * s, conc.height * s)
    }
    g.fillStyle = ph ? 'rgba(8,8,10,0.86)' : 'rgba(8,8,10,0.7)'
    g.fillRect(0, 0, CW, CH)
    const v = g.createRadialGradient(CW / 2, CH / 2, CH * 0.3, CW / 2, CH / 2, CW * 0.7)
    v.addColorStop(0, 'rgba(0,0,0,0)')
    v.addColorStop(1, 'rgba(0,0,0,0.55)')
    g.fillStyle = v
    g.fillRect(0, 0, CW, CH)
  }

  g.textBaseline = 'alphabetic'
  g.textAlign = 'left'
  g.fillStyle = '#d8c8a8'
  g.fillRect(70, 690, 96, 5)
  g.fillStyle = '#c9bfae'
  g.font = `700 44px ${FONT}`
  g.fillText(`PROJECT ${p.no}`, 70, 752)
  g.fillStyle = ph ? '#8d8b86' : '#ffffff'
  g.font = `800 112px ${FONT}`
  g.fillText(p.title, 70, 862, 1460)
  g.fillStyle = '#b4b2ac'
  g.font = `500 42px ${FONT}`
  g.fillText(p.type, 70, 918, 1460)
  g.font = `500 34px ${FONT}`
  g.fillStyle = '#8d8b86'
  g.fillText(
    ph ? 'Add this project in src/data/projects.js' : (p.tech || []).join('  ·  '),
    70,
    966,
    1460
  )
}

const hintTexture = () =>
  makeTex(700, 105, (g) => {
    g.fillStyle = '#e9e7e2'
    g.fillRect(0, 0, 700, 105)
    g.fillStyle = '#0b0b0d'
    g.font = `700 42px ${FONT}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('VIEW CASE STUDY ↗', 350, 55)
  })

const poolTexture = () =>
  makeTex(256, 256, (g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    r.addColorStop(0, 'rgba(255,226,192,0.9)')
    r.addColorStop(1, 'rgba(255,226,192,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 256, 256)
  })

/* ---------- Real shards ---------- */
// The card is cut into irregular pieces: some triangles, some four-sided.
// Every piece carries its own animation values, so the GPU moves them all.

function buildShards(idx, side) {
  let seed = 17 + idx * 131
  const rnd = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let n = 0; n < 6; n++) rnd()
  const lerp = (a, b, t) => a + (b - a) * t
  const TW = LW / COLS
  const TH = LH / ROWS

  // Grid of points, with the inside shaken loose (the outer edge stays straight)
  const V = []
  for (let r = 0; r <= ROWS; r++) {
    const row = []
    for (let c = 0; c <= COLS; c++) {
      let x = -LW / 2 + c * TW
      let y = LH / 2 - r * TH
      if (c > 0 && c < COLS) x += (rnd() - 0.5) * TW * 0.8
      if (r > 0 && r < ROWS) y += (rnd() - 0.5) * TH * 0.8
      row.push([x, y])
    }
    V.push(row)
  }

  // Each cell becomes one four-sided piece, or two triangles cut along a random diagonal.
  // A triangle is [a, b, c, skip]: skip is the index of a vertex whose opposite edge
  // is an inner seam of a four-sided piece (so no crack is drawn there).
  const pieces = []
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const tl = V[r][c]
      const tr = V[r][c + 1]
      const bl = V[r + 1][c]
      const br = V[r + 1][c + 1]
      const m = rnd()
      if (m < 0.34) {
        pieces.push({ pts: [tl, tr, bl, br], tris: [[tl, bl, br, 1], [tl, br, tr, 2]] })
      } else if (m < 0.67) {
        pieces.push({ pts: [tl, bl, br], tris: [[tl, bl, br, -1]] })
        pieces.push({ pts: [tl, br, tr], tris: [[tl, br, tr, -1]] })
      } else {
        pieces.push({ pts: [tl, bl, tr], tris: [[tl, bl, tr, -1]] })
        pieces.push({ pts: [tr, bl, br], tris: [[tr, bl, br, -1]] })
      }
    }
  }

  const pos = []
  const center = []
  const scatter = []
  const spin = []
  const vel = []
  const misc = []
  const bary = []

  for (const pc of pieces) {
    const cx = pc.pts.reduce((s, q) => s + q[0], 0) / pc.pts.length
    const cy = pc.pts.reduce((s, q) => s + q[1], 0) / pc.pts.length
    const dist = Math.hypot(cx / (LW / 2), cy / (LH / 2)) / 1.414

    const sc = [lerp(-0.6, 4.2, rnd()) * -side, lerp(-0.7, 3.6, rnd()), lerp(-3.5, 2.5, rnd())]
    const sp = [(rnd() - 0.5) * Math.PI * 1.8, (rnd() - 0.5) * Math.PI * 1.8, (rnd() - 0.5) * Math.PI * 1.8]
    const ve = [(rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.6]
    const mi = [0.25 * rnd() + 0.15 * dist, lerp(0.5, 1.2, rnd()), lerp(0.55, 1.2, rnd()), rnd() * 6.28]

    for (const tri of pc.tris) {
      for (let j = 0; j < 3; j++) {
        const q = tri[j]
        pos.push(q[0], q[1], 0)
        center.push(cx, cy, 0)
        scatter.push(...sc)
        spin.push(...sp)
        vel.push(...ve)
        misc.push(...mi)
        const b = [0, 0, 0]
        b[j] = 1
        if (tri[3] >= 0) b[tri[3]] += 1 // pushes that edge out of range so no crack is drawn
        bary.push(...b)
      }
    }
  }

  const g = new THREE.BufferGeometry()
  const add = (name, arr, n) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(arr), n))
  add('position', pos, 3)
  add('aCenter', center, 3)
  add('aScatter', scatter, 3)
  add('aSpin', spin, 3)
  add('aVel', vel, 3)
  add('aMisc', misc, 4)
  add('aBary', bary, 3)
  return g
}

const VERT = /* glsl */ `
  uniform float uA;
  uniform float uTime;
  uniform vec2 uSize;
  attribute vec3 aCenter;
  attribute vec3 aScatter;
  attribute vec3 aSpin;
  attribute vec3 aVel;
  attribute vec4 aMisc;
  attribute vec3 aBary;
  varying vec2 vUv;
  varying vec3 vBary;
  varying float vProg;
  varying float vSeed;

  mat3 rotXYZ(vec3 r) {
    float cx = cos(r.x), sx = sin(r.x);
    float cy = cos(r.y), sy = sin(r.y);
    float cz = cos(r.z), sz = sin(r.z);
    mat3 mx = mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx);
    mat3 my = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
    mat3 mz = mat3(cz, sz, 0.0, -sz, cz, 0.0, 0.0, 0.0, 1.0);
    return mz * my * mx;
  }

  void main() {
    vUv = position.xy / uSize + 0.5;
    vBary = aBary;
    vSeed = fract(sin(dot(aCenter.xy, vec2(12.9898, 78.233))) * 43758.5453);

    float pr = clamp((uA - aMisc.x) / 0.6, 0.0, 1.0);
    float e = 1.0 - pow(1.0 - pr, 3.0);
    float f = 1.0 - e;
    vProg = e;

    vec3 local = (position - aCenter) * mix(aMisc.z, 1.003, e);
    local = rotXYZ((aSpin + aVel * uTime) * f) * local;
    float w = uTime * aMisc.y + aMisc.w;
    vec3 wob = vec3(cos(w) * 0.1, sin(w) * 0.14, sin(w * 0.7) * 0.08);

    vec3 pos = aCenter + (aScatter + wob) * f + local;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uTint;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vBary;
  varying float vProg;
  varying float vSeed;

  void main() {
    vec4 c = texture2D(uMap, vUv);

    // Soft edge on each loose shard; it fades away completely as the piece locks in
    vec3 d = max(fwidth(vBary) * 1.4, vec3(0.0001));
    vec3 a = smoothstep(vec3(0.0), d, vBary);
    float edge = 1.0 - min(min(a.x, a.y), a.z);

    float shade = mix(0.42, uTint, vProg) * (0.94 + 0.06 * vSeed);
    vec3 col = c.rgb * shade;
    col *= 1.0 - edge * 0.75 * (1.0 - vProg);

    gl_FragColor = vec4(col, uOpacity);
    #include <colorspace_fragment>
  }
`

/* ---------- One project ---------- */

function Project({ p, i, onSelect }) {
  const spot = useMemo(() => spotFor(i), [i])
  const side = Math.sign(spot.x)
  const ph = !!p.placeholder
  const showHint = p.id !== 'authentra-ceylon'

  const group = useRef()
  const tilt = useRef()
  const hintMat = useRef()
  const poolMat = useRef()
  const hover = useRef(false)
  const live = useRef(false)
  const flash = useRef(0)
  const lockT = useRef(99)
  const sounded = useRef(false)
  const imgRef = useRef(null)
  const concRef = useRef(null)

  const hint = useMemo(() => hintTexture(), [])
  const pool = useMemo(() => poolTexture(), [])
  const geo = useMemo(() => buildShards(i, side), [i, side])

  const card = useMemo(() => {
    const canvas = makeCanvas(CW, CH)
    drawCard(canvas, p, null, null)
    return { canvas, tex: newTexture(canvas) }
  }, [p])

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: card.tex },
          uTint: { value: IDLE },
          uOpacity: { value: 0 },
          uFlash: { value: 0 },
          uHover: { value: 0 },
          uSweep: { value: 0 },
          uA: { value: 0 },
          uTime: { value: 0 },
          uSize: { value: new THREE.Vector2(LW, LH) },
        },
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        side: THREE.DoubleSide,
      }),
    [card]
  )

  // Load the concrete and the photo (or a sample screenshot); redraw when ready
  useEffect(() => {
    let alive = true
    const redraw = () => {
      if (!alive) return
      drawCard(card.canvas, p, imgRef.current, concRef.current)
      card.tex.needsUpdate = true
    }
    if (document.fonts) document.fonts.ready.then(redraw)
    loadConcrete((c) => {
      concRef.current = c
      redraw()
    })
    let im
    if (!ph && p.image) {
      im = new Image()
      im.onload = () => {
        imgRef.current = im
        redraw()
      }
      im.onerror = () => {
        if (DEMO[p.id]) {
          imgRef.current = demoPhoto(p.id)
          redraw()
        }
      }
      im.src = p.image
    }
    return () => {
      alive = false
      if (im) {
        im.onload = null
        im.onerror = null
      }
    }
  }, [p, card, ph])

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const d = state.camera.position.z - spot.z
    // 0 = scattered and invisible, 1 = fully assembled; shatters again as you leave
    const a = smooth(13, 6.5, d) * (1 - smooth(-0.5, -7, d))

    const g = group.current
    // Sound: one soft thud as the pieces snap together, in step with what you see
    const snd = a > 0.8 && !ph
    if (snd && !sounded.current) audio.thud(0.6)
    sounded.current = snd

    g.visible = a > 0.002
    const was = live.current
    live.current = a > 0.92

    // The moment it locks together
    if (live.current && !was) {
      flash.current = 1
      lockT.current = 0
    }

    if (!g.visible) {
      if (hover.current) {
        hover.current = false
        document.body.style.cursor = 'auto'
      }
      return
    }

    const u = mat.uniforms
    u.uA.value = a
    u.uTime.value = t

    flash.current *= Math.exp(-dt * 4.5)
    const hot = hover.current && !ph
    u.uOpacity.value = smooth(0, 0.1, a)
    u.uTint.value += ((hot ? HOT : IDLE) - u.uTint.value) * 0.12
    u.uFlash.value = flash.current
    u.uHover.value += ((hot ? 1 : 0) - u.uHover.value) * 0.15
    u.uSweep.value = ((t * 0.3 + i * 0.7) % 3.4) - 1.0

    if (showHint) {
      hintMat.current.opacity += ((hot ? 1 : 0) - hintMat.current.opacity) * 0.15
    }

    // Hover tilt toward the cursor, plus the settle bounce after locking in
    const tr = tilt.current.rotation
    tr.x += ((hot ? -state.pointer.y * 0.07 : 0) - tr.x) * 0.1
    tr.y += ((hot ? state.pointer.x * 0.09 : 0) - tr.y) * 0.1
    lockT.current += dt
    const lt = lockT.current
    const bounce = lt < 1.5 ? Math.exp(-lt * 5) * Math.sin(lt * 20) * 0.03 : 0
    tilt.current.scale.setScalar(1 + bounce)

    // Soft light pool on the floor
    poolMat.current.opacity = (0.1 + 0.22 * flash.current) * smooth(0.6, 1, a)
  })

  const over = (e) => {
    e.stopPropagation()
    if (!live.current || ph) return
    if (!hover.current) audio.hover()
    hover.current = true
    document.body.style.cursor = 'pointer'
  }
  const out = () => {
    hover.current = false
    document.body.style.cursor = 'auto'
  }
  const click = (e) => {
    e.stopPropagation()
    if (live.current && !ph) onSelect(p.id)
  }

  return (
    <group ref={group} position={[spot.x, 0, spot.z]} rotation={[0, spot.ry, 0]} visible={false}>
      {/* Soft warm light pool on the floor */}
      <mesh position={[0, 0.015, 0.1]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[4.6, 4.6]} />
        <meshBasicMaterial
          ref={poolMat}
          map={pool}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <group ref={tilt} position={[0, FRONT_Y, 0]}>
        {/* The shards */}
        <mesh geometry={geo} material={mat} frustumCulled={false} raycast={() => null} />

        {/* Invisible plane that receives hover and click */}
        <mesh position={[0, 0, 0.02]} onClick={click} onPointerOver={over} onPointerOut={out}>
          <planeGeometry args={[LW, LH]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {showHint && (
          <mesh position={[LW / 2 - 0.75, -LH / 2 + 0.2, 0.03]} raycast={() => null}>
            <planeGeometry args={[1.4, 0.21]} />
            <meshBasicMaterial
              ref={hintMat}
              map={hint}
              transparent
              opacity={0}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        )}
      </group>
    </group>
  )
}

export default function Projects({ onSelect }) {
  return projects.map((p, i) => <Project key={p.id} p={p} i={i} onSelect={onSelect} />)
}