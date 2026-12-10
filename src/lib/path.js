import { projects } from '../data/projects'
import { skillGroups } from '../data/skills'
import { timeline } from '../data/experience'

// ---- Projects ----
export const N = projects.length
export const SPACING = 7 // distance between projects
export const FIRST_Z = -12 // where the first project stands
export const LAST_Z = FIRST_Z - (N - 1) * SPACING
export const projectZ = (i) => FIRST_Z - i * SPACING

// Everything after the projects is shifted back by S (a negative number)
export const S = LAST_Z - 3 + 26

// ---- Skill doors ----
export const G = skillGroups.length
export const GATE_Z0 = -40 // first door (before the S shift)
export const GATE_STEP = 11 // distance between doors
export const HOLD_DIST = 4.6 // how far in front of a door the camera stops
export const HOLD_U = 12 // how long a stop lasts

// Everything after the skills is shifted back by S2
export const S2 = S + (GATE_Z0 - (G - 1) * GATE_STEP + 69)

// ---- Camera ----
export const START_Z = 6
export const EYE_Y = 1.7 // camera height normally
export const HALL_MID_Y = 3.5 // middle of the hall (the rotation centre)
export const ROLL_ANGLE = Math.PI / 2

// 0 before a, 1 after b (works in either direction), eased
export const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export const gateZ = (k) => GATE_Z0 - k * GATE_STEP + S // world z of door k

// ---- After the skills: dead end, drop, shaft, lower hall ----
export const WALK_AFTER = 14 // quiet walk after the world rolls back upright
export const SHAFT_W = 10
export const SHAFT_D = 12
export const ZSTOP = S2 - 78 - WALK_AFTER // the camera stops here, at the dead end
export const HALL_END = ZSTOP - SHAFT_D / 2 // the dead-end wall
export const HALL_L = 10 - HALL_END
export const HALL_CZ = (10 + HALL_END) / 2

export const EXP_N = timeline.length
export const YFIRST = 11 // depth of the first landing
export const YSTEP = 9 // distance between landings
export const HOLD_H = 5.2 // how far above a landing the camera stops
export const BOTTOM_GAP = 13 // from the last landing to the bottom floor
export const landingY = (j) => -(YFIRST + j * YSTEP)
export const YB = landingY(EXP_N - 1) - BOTTOM_GAP // the bottom floor
export const LOWER_L = 30 // length of the lower hall
export const LOWER_END = HALL_END - LOWER_L // its far wall (the doorway of light)

export const PAUSE_U = 3 // the pause at the dead end (bigger = longer)
export const FOLD_F0 = 3 // scroll before the camera starts to fall
export const EXP_HOLD_U = 6 // how long each landing stop lasts

const D1 = START_Z - ZSTOP // distance travelled when the dead end is reached
export const DEPTH_B = -YB // how far down the bottom floor is
export const DD_B = FOLD_F0 + DEPTH_B // distance after the dead end when the camera reaches the bottom
export const END_Z = LOWER_END + 10 // where the camera ends up
export const TRAVEL = D1 + DD_B + (ZSTOP - END_Z)

export const landingHoldDepth = (j) => EYE_Y - (landingY(j) + HOLD_H)

// ---- Stops: places where the camera holds still while you keep scrolling ----
const holds = []
let acc = 0
const addHold = (d, len) => {
  holds.push({ d, u0: d + acc, len })
  acc += len
}
for (let k = 0; k < G; k++) addHold(START_Z - (gateZ(k) + HOLD_DIST), HOLD_U)
addHold(D1, PAUSE_U)
for (let j = 0; j < EXP_N; j++) addHold(D1 + FOLD_F0 + landingHoldDepth(j), EXP_HOLD_U)

export const PAUSE_IDX = G
export const landIdx = (j) => G + 1 + j

export const TOTAL = TRAVEL + acc // total scroll length, stops included

// scroll (0 to 1) to distance along the path, with the stops built in
export const distAt = (p) => {
  const u = p * TOTAL
  let off = 0
  for (const h of holds) {
    if (u < h.u0) break
    if (u <= h.u0 + h.len) return h.d
    off += h.len
  }
  return u - off
}

// distance along the path back to scroll (0 to 1)
export const pOfD = (d) => {
  let off = 0
  for (const h of holds) if (h.d < d - 1e-6) off += h.len
  return (d + off) / TOTAL
}

export const pAt = (z) => pOfD(START_Z - z) // for places in the horizontal hall
export const pAtDepth = (depth) => pOfD(D1 + FOLD_F0 + depth) // for places in the shaft

// Where the camera is for a given scroll
export const pathAt = (p) => {
  const d = distAt(p)
  if (d <= D1) return { z: START_Z - d, depth: 0, pitch: 0, dd: 0 }
  const dd = d - D1
  if (dd <= DD_B) {
    const down = smooth(0, 5, dd)
    const up = 1 - smooth(DD_B - 9, DD_B, dd)
    return {
      z: ZSTOP,
      depth: Math.max(0, dd - FOLD_F0),
      pitch: -(Math.PI / 2) * down * up,
      dd,
    }
  }
  return { z: ZSTOP - (dd - DD_B), depth: DEPTH_B, pitch: 0, dd }
}

export const zAt = (p) => pathAt(p).z

// How far through stop k we are (below 0 = before, above 1 = after)
export const holdAt = (k, p) => (p * TOTAL - holds[k].u0) / holds[k].len

// Which skill door we are at (for the counter)
export const gateAt = (p) => {
  const u = p * TOTAL
  let i = 0
  holds.slice(0, G).forEach((h, k) => {
    if (u >= h.u0 - 6) i = k
  })
  return i
}

// 0 = upright, 1 = rotated 90 degrees (z = the camera's world z)
export const rollAt = (z) => smooth(-26, -34, z - S) * (1 - smooth(-70, -78, z - S2))