import { G, noise, smooth, stroke, type CellOut, type FieldState, type Motif } from "@/components/shared/ascii-field"

/**
 * The Approach stage: one ASCII field behind the whole section.
 *
 * In front, an illustration of the method at work, drawn in type: two phone
 * screens, a hand placing a tile into a card, a second hand drawing a star
 * along a pen-tool curve, and loose shapes floating beside them. Behind it, a
 * busy ground of moving contour lines and drifting glyphs, so the glass card
 * laid over the field has something alive under it. The ground goes quiet
 * behind the heading so the heading reads on paper.
 *
 * Geometry is in illustration units (u right, v down, the phones about two
 * units tall), placed by `layout`, which the section measures from its own
 * DOM and updates on resize.
 */

export interface Rect {
  x0: number
  y0: number
  x1: number
  y1: number
}

export interface SceneLayout {
  /** Where the illustration's origin sits, 0..1 across and down the field. */
  x: number
  y: number
  /** One illustration unit, as a fraction of the field's height. */
  unit: number
  /** Areas (0..1 of the field) where the ground stays quiet. */
  quiet: Rect[]
  /** Areas where it runs busiest: under the glass. */
  busy: Rect[]
}

/* ── 2D shapes ───────────────────────────────────────────────────────────── */

const len = Math.hypot
function rbox(x: number, y: number, hx: number, hy: number, r: number) {
  const qx = Math.abs(x) - hx + r
  const qy = Math.abs(y) - hy + r
  return len(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
}
function seg(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax
  const dy = by - ay
  const k = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
  return len(x - ax - dx * k, y - ay - dy * k)
}
const fract = (v: number) => v - Math.floor(v)
const hash = (a: number, b: number) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453)

type Sd = (u: number, v: number) => number

/* ── Drawing state, shared by the helpers below for one frame ────────────── */

// One glyph cell, in illustration units (wide and tall).
let CW = 0.03
let CH = 0.05
// The last gradient taken (unit length, pointing out of the shape).
let GX = 0
let GY = 0

function grad(sd: Sd, u: number, v: number) {
  const e = Math.min(CW, CH) * 0.5
  const dx = sd(u + e, v) - sd(u - e, v)
  const dy = sd(u, v + e) - sd(u, v - e)
  const l = len(dx, dy) || 1
  GX = dx / l
  GY = dy / l
}
/** Half a glyph across the edge, at whatever slope it runs. */
const halfCell = () => 0.5 * (Math.abs(GX) * CW + Math.abs(GY) * CH)
const near = (d: number) => Math.abs(d) < Math.max(CW, CH)

function set(out: CellOut, b: number, a: number, g = 0) {
  out.b = b
  out.a = a
  out.g = g
}

// Tones, as a cell's `a`, from TONE_FLOOR: navy (-0.5), lavender (0, what
// most of the picture is drawn in), cyan (0.5), white (1).
export const TONES = ["#2030C4", "#949EFF", "#8ADCFF", "#E8EBFF"]
export const TONE_FLOOR = -0.5
/** The warm spark: only on the thing being moved or decided. */
export const SPARK = "#F2B872"
const SHADOW = -0.5
const CYAN = 0.5
const WHITE = 1

/** An outline one glyph thick, drawn with the glyph that follows it. */
function line(sd: Sd, u: number, v: number, out: CellOut, b: number, a: number) {
  const d = sd(u, v)
  if (!near(d)) return false
  grad(sd, u, v)
  if (Math.abs(d) > halfCell()) return false
  set(out, b, a, stroke(-GY, GX))
  return true
}

// The key light, from the upper left and in front: x, y (down), z (out).
const LX = -0.48
const LY = -0.58
const LZ = 0.66

/** How a rounded form of the given radius is lit at depth s inside its
 *  edge, facing outward along (GX, GY): a pillow, so tubes read as tubes. */
function pillow(s: number, r: number) {
  const k = Math.min(s, r)
  const h = Math.sqrt(Math.max(1e-6, r * r - (r - k) * (r - k)))
  const slope = (r - k) / h
  const nx = GX * slope
  const ny = GY * slope
  const nl = 1 / Math.sqrt(nx * nx + ny * ny + 1)
  const diff = Math.max(0, (nx * LX + ny * LY + LZ) * nl)
  // A tight highlight where the surface turns toward the light.
  const spec = Math.pow(Math.max(0, (nx * -0.3 + ny * -0.42 + 0.86) * nl), 18)
  return { diff, spec }
}

/** A filled, lit form: an inked outline and a rounded body. */
function solid(sd: Sd, u: number, v: number, out: CellOut, a: number, base = 0.12, r = 0.06) {
  const d = sd(u, v)
  if (d > Math.max(CW, CH)) return false
  grad(sd, u, v)
  const h = halfCell()
  if (Math.abs(d) <= h) {
    set(out, 1, a, stroke(-GY, GX))
    return true
  }
  if (d > 0) return false
  const { diff, spec } = pillow(-d, r)
  // A little ordered grain, so a broad face never fills with one glyph.
  const grain = (hash(Math.floor(u / CW), Math.floor(v / CH)) - 0.5) * 0.09
  // Light falls off toward the lower right of the form as a whole.
  const fall = 0.08 * Math.max(-1, Math.min(1, (u * 0.6 + v * 0.8) * 1.5))
  set(out, Math.max(0.06, Math.min(1, base + 0.62 * diff + 0.3 * spec + grain - fall)), a)
  return true
}

/* ── Fixed geometry ──────────────────────────────────────────────────────── */

const FRONT: Sd = (u, v) => rbox(u + 0.04, v - 0.04, 0.42, 0.8, 0.09)
const BACK: Sd = (u, v) => rbox(u - 0.24, v + 0.16, 0.4, 0.76, 0.09)
const CARD1: Sd = (u, v) => rbox(u + 0.04, v + 0.24, 0.34, 0.25, 0.07)
const CARD2: Sd = (u, v) => rbox(u + 0.04, v - 0.31, 0.34, 0.24, 0.07)
const TAB: Sd = (u, v) => rbox(u + 0.04, v - 0.71, 0.33, 0.055, 0.055)
const DASH: Sd = (u, v) => rbox(u - 0.15, v + 0.15, 0.1, 0.1, 0.025)
const CHIP: Sd = (u, v) => rbox(u - 0.15, v + 0.38, 0.11, 0.04, 0.04)
const BACKBTN: Sd = (u, v) => rbox(u + 0.33, v + 0.66, 0.05, 0.05, 0.015)
const MENU: Sd = (u, v) => rbox(u - 0.25, v + 0.66, 0.05, 0.05, 0.015)
const BACK_MENU: Sd = (u, v) => rbox(u - 0.53, v + 0.82, 0.05, 0.05, 0.015)
const BACK_CARD: Sd = (u, v) => rbox(u - 0.24, v + 0.38, 0.34, 0.25, 0.07)

// The star being drawn: eight points, uneven, as one closed path.
const STAR_C = [-0.1, 0.31] as const
const STAR: number[] = []
{
  const outer = [0.2, 0.16, 0.22, 0.15, 0.2, 0.17, 0.21, 0.14]
  for (let i = 0; i <= 16; i++) {
    const k = i % 16
    const r = k % 2 ? 0.075 : outer[k / 2]
    const a = (k / 16) * Math.PI * 2 - Math.PI / 2
    STAR.push(STAR_C[0] + Math.cos(a) * r, STAR_C[1] + Math.sin(a) * r)
  }
}
const STAR_LEN: number[] = [0]
for (let i = 1; i <= 16; i++)
  STAR_LEN.push(STAR_LEN[i - 1] + len(STAR[i * 2] - STAR[i * 2 - 2], STAR[i * 2 + 1] - STAR[i * 2 - 1]))
const STAR_TOTAL = STAR_LEN[16]

// The pen-tool curve through the star, with an anchor at each end.
const CURVE: number[] = []
const C0 = [-0.62, 0.1] as const
const C1 = [0.02, 0.1] as const
const C2 = [0.05, 0.57] as const
for (let i = 0; i <= 24; i++) {
  const k = i / 24
  const m = 1 - k
  CURVE.push(m * m * C0[0] + 2 * m * k * C1[0] + k * k * C2[0], m * m * C0[1] + 2 * m * k * C1[1] + k * k * C2[1])
}

function inStar(u: number, v: number) {
  let inside = false
  for (let i = 0, j = 15; i < 16; j = i++) {
    const xi = STAR[i * 2]
    const yi = STAR[i * 2 + 1]
    const xj = STAR[j * 2]
    const yj = STAR[j * 2 + 1]
    if (yi > v !== yj > v && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/* ── The scene ───────────────────────────────────────────────────────────── */

const CYCLE = 8

/** The scene, and a way to move it: `place` takes a fresh layout whenever
 *  the section's DOM changes size. */
export function approachScene(): { motifs: Motif[]; place: (next: SceneLayout) => void } {
  const layout: SceneLayout = { x: 0.4, y: 0.55, unit: 0.25, quiet: [], busy: [] }
  // Animated state, set once a frame.
  let tx = 0 // the tile
  let ty = 0
  let tRot = 0
  let tScale = 1
  let hx = 0 // the pointing hand's fingertip
  let hy = 0
  let drawn = 0 // the star's outline, 0..1 of its length
  let fill = 0 // the star's fill, 0..1
  let px = 0 // the pencil's point
  let py = 0
  let type1 = 1 // the header's title lines, typing in
  let type2 = 1
  let bob = 0
  let time = 0
  // Bounds of the drawing hand and pencil, refreshed each frame.
  let pu0 = 0
  let pu1 = 0
  let pv0 = 0
  let pv1 = 0
  // The ground's field, sampled on a grid two cells apart and blended
  // between, so each cell costs a lookup rather than six noise calls.
  let gw = 0
  let gh = 0
  let gStep = 0.01
  let gStepY = 0.01
  let gField = new Float32Array(0)
  let gDx = new Float32Array(0)
  let gDy = new Float32Array(0)
  // Where the ground is quiet (the heading, around the illustration) and
  // busy (under the glass), on the same grid; rebuilt when the layout moves.
  let gQuiet = new Float32Array(0)
  let gBusy = new Float32Array(0)
  let maskFor = ""

  // The pencil runs down and right from its point.
  const DX = 0.8
  const DY = 0.6
  const NX = -DY // across the pencil, toward its underside
  const NY = DX

  const tile: Sd = (u, v) => {
    const c = Math.cos(tRot)
    const s = Math.sin(tRot)
    const lu = ((u - tx) * c + (v - ty) * s) / tScale
    const lv = (-(u - tx) * s + (v - ty) * c) / tScale
    return rbox(lu, lv, 0.11, 0.11, 0.035) * tScale
  }

  // The pointing hand, by part, so the fingers can be drawn over the palm.
  const index: Sd = (u, v) => seg(u, v, hx - 0.42, hy + 0.01, hx - 0.05, hy) - 0.058
  const fingers: Sd = (u, v) => {
    let d = seg(u, v, hx - 0.6, hy + 0.075, hx - 0.38, hy + 0.09) - 0.05
    for (let k = 0; k < 3; k++) {
      const fy = hy + 0.17 + k * 0.095
      d = Math.min(d, seg(u, v, hx - 0.62, fy, hx - 0.43 + k * 0.015, fy) - 0.05)
    }
    return d
  }
  const palm: Sd = (u, v) =>
    Math.min(
      rbox(u - (hx - 0.7), v - (hy + 0.21), 0.14, 0.19, 0.08),
      seg(u, v, hx - 0.74, hy + 0.22, hx - 1.7, hy + 0.55) - 0.15,
    )
  const hand: Sd = (u, v) => Math.min(index(u, v), fingers(u, v), palm(u, v))
  const seams: Sd = (u, v) => Math.min(Math.abs(index(u, v)), Math.abs(fingers(u, v)))

  // The drawing hand: its grip a little way up the pencil.
  const gx = () => px + DX * 0.3
  const gy = () => py + DY * 0.3
  const penFinger: Sd = (u, v) => seg(u, v, gx() + DX * 0.26 - NX * 0.03, gy() + DY * 0.26 - NY * 0.03, gx() - DX * 0.03 - NX * 0.045, gy() - DY * 0.03 - NY * 0.045) - 0.052
  const penHand: Sd = (u, v) => {
    const cx = gx() + DX * 0.24 + NX * 0.14
    const cy = gy() + DY * 0.24 + NY * 0.14
    return Math.min(
      len(u - cx, v - cy) - 0.17,
      seg(u, v, cx, cy, cx + DX * 0.95 + NX * 0.15, cy + DY * 0.95 + NY * 0.15) - 0.16,
      seg(u, v, cx - NX * 0.02, cy - NY * 0.02, gx() + NX * 0.07 - DX * 0.01, gy() + NY * 0.07 - DY * 0.01) - 0.05,
      seg(u, v, cx + DX * 0.02 + NX * 0.1, cy + DY * 0.02 + NY * 0.1, gx() + DX * 0.04 + NX * 0.12, gy() + DY * 0.04 + NY * 0.12) - 0.05,
    )
  }
  const penSeams: Sd = (u, v) => {
    const cx = gx() + DX * 0.24 + NX * 0.14
    const cy = gy() + DY * 0.24 + NY * 0.14
    return Math.abs(seg(u, v, cx - NX * 0.02, cy - NY * 0.02, gx() + NX * 0.07 - DX * 0.01, gy() + NY * 0.07 - DY * 0.01) - 0.05)
  }
  // Along and across the pencil, from its point.
  const along = (u: number, v: number) => (u - px) * DX + (v - py) * DY
  const across = (u: number, v: number) => (u - px) * NX + (v - py) * NY
  const pencil: Sd = (u, v) => {
    const k = along(u, v)
    const r = Math.abs(across(u, v))
    if (k < 0) return len(u - px, v - py)
    const w = k < 0.08 ? 0.006 + (0.03 * k) / 0.08 : 0.036
    return Math.max(r - w, k - 0.78)
  }

  const arch: Sd = (u, v) => {
    const ax = u - 0.94
    const ay = v + 0.12 - bob * 0.04
    if (ay < 0) return Math.abs(len(ax, ay) - 0.22) - 0.065
    return Math.min(len(ax - 0.22, ay), len(ax + 0.22, ay)) - 0.065
  }
  const pill: Sd = (u, v) => seg(u, v, -0.95, 0.5 + bob * 0.03, -0.55, 0.5 + bob * 0.03) - 0.085

  /** Hatching: ruled stripes across a filled form. */
  const hatch = (out: CellOut, s: number, g: number) => {
    if (fract(s) < 0.34) set(out, 0.85, CYAN, g)
    else set(out, 0.16, SHADOW, G.dot)
  }

  /** The front phone's screen; true when the cell is the screen's. */
  function frontScreen(u: number, v: number, out: CellOut): boolean {
    // Header: back button, the title typing in, the menu, a rule.
    if (line(BACKBTN, u, v, out, 0.95, 0)) return true
    if (Math.abs(u + 0.33) < CW * 0.5 && Math.abs(v + 0.66) < CH * 0.5) return set(out, 1, 0, G.lt), true
    if (MENU(u, v) < 0) {
      const row = Math.abs(v + 0.66) < CH * 0.5
      return set(out, 1, 1, row ? G.equals : G.hash), true
    }
    if (Math.abs(v + 0.695) < CH * 0.5 && u > -0.17 && u < -0.17 + 0.27 * type1) return set(out, 0.95, 0, G.dash), true
    if (Math.abs(v + 0.635) < CH * 0.5 && u > -0.12 && u < -0.12 + 0.16 * type2) return set(out, 0.7, 0, G.dash), true
    if (Math.abs(v + 0.56) < CH * 0.5 && Math.abs(u + 0.04) < 0.42) return set(out, 0.9, 0, G.dash), true

    // Card one: the slot the tile drops into, a label chip, a dashed add box.
    if (line(CARD1, u, v, out, 0.9, 0)) return true
    if (line(CHIP, u, v, out, 0.9, 0)) return true
    if (CHIP(u, v) < 0) {
      const wave = Math.abs(v + 0.38) < CH * 0.5 && Math.abs(u - 0.15) < 0.075
      return set(out, wave ? 1 : 0, 0, wave ? G.tilde : 0), true
    }
    {
      const d = DASH(u, v)
      if (near(d)) {
        grad(DASH, u, v)
        if (Math.abs(d) <= halfCell()) {
          const s = Math.abs(GX) > Math.abs(GY) ? v : u
          const on = fract(s * 14 - time * 0.6) < 0.55
          return set(out, on ? 0.85 : 0, 0, on ? stroke(-GY, GX) : 0), true
        }
      }
    }
    {
      const cu = u - 0.15
      const cv = v + 0.15
      const hBar = Math.abs(cv) < CH * 0.5 && Math.abs(cu) < 0.05
      const vBar = Math.abs(cu) < CW * 0.5 && Math.abs(cv) < 0.05
      if (hBar || vBar) return set(out, 1, 1, hBar && vBar ? G.plus : hBar ? G.dash : G.bar), true
    }
    // A faint outline where the tile will land, until it does.
    if (tx > -0.25 ? false : line((a, b) => rbox(a + 0.2, b + 0.25, 0.11, 0.11, 0.035), u, v, out, 0.3, 0)) {
      if (fract((u + v) * 9) < 0.5) return true
      set(out, 0, 0)
      return true
    }

    // Card two: the star going down along the pen tool's curve.
    if (line(CARD2, u, v, out, 0.9, 0)) return true
    if (Math.abs(u - STAR_C[0]) < 0.25 && Math.abs(v - STAR_C[1]) < 0.25) {
      if (fill > 0.02 && inStar(u, v)) {
        const lit = smooth(0.25, -0.05, len(u - STAR_C[0] + 0.05, v - STAR_C[1] + 0.06))
        set(out, (0.45 + 0.5 * lit) * fill, WHITE)
        out.w = fill
        return true
      }
      const reach = drawn * STAR_TOTAL
      for (let i = 0; i < 16; i++) {
        if (STAR_LEN[i] > reach) break
        const ax = STAR[i * 2]
        const ay = STAR[i * 2 + 1]
        let bx = STAR[i * 2 + 2]
        let by = STAR[i * 2 + 3]
        const room = reach - STAR_LEN[i]
        const full = STAR_LEN[i + 1] - STAR_LEN[i]
        if (room < full) {
          bx = ax + ((bx - ax) * room) / full
          by = ay + ((by - ay) * room) / full
        }
        const ex = bx - ax
        const ey = by - ay
        const l = len(ex, ey) || 1
        const tol = 0.5 * (Math.abs(ey / l) * CW + Math.abs(ex / l) * CH)
        if (seg(u, v, ax, ay, bx, by) < tol) return set(out, 1, CYAN, stroke(ex, ey)), true
      }
    }
    for (let i = 0; u > -0.66 && u < 0.1 && v > 0.06 && v < 0.6 && i < 24; i++) {
      const ax = CURVE[i * 2]
      const ay = CURVE[i * 2 + 1]
      const bx = CURVE[i * 2 + 2]
      const by = CURVE[i * 2 + 3]
      const ex = bx - ax
      const ey = by - ay
      const l = len(ex, ey) || 1
      const tol = 0.5 * (Math.abs(ey / l) * CW + Math.abs(ex / l) * CH)
      if (seg(u, v, ax, ay, bx, by) < tol) return set(out, 0.55, CYAN, stroke(ex, ey)), true
    }

    // The tab bar: a soft pill holding four icons.
    if (line(TAB, u, v, out, 0.85, 0)) return true
    if (TAB(u, v) < 0) {
      const icons = [G.caret, G.ring, G.hash, G.star]
      for (let i = 0; i < 4; i++) {
        if (Math.abs(u - (-0.26 + i * 0.15)) < CW * 0.5 && Math.abs(v - 0.71) < CH * 0.5)
          return set(out, 1, i === 0 ? 1 : 0, icons[i]), true
      }
      return set(out, 0.12, 0, G.dot), true
    }
    return false
  }

  /** The back phone's visible edge of screen. */
  function backScreen(u: number, v: number, out: CellOut): boolean {
    if (BACK_MENU(u, v) < 0) return set(out, 0.75, 0.5, Math.abs(v + 0.82) < CH * 0.5 ? G.equals : G.hash), true
    if (Math.abs(v + 0.835) < CH * 0.5 && u > 0.12 && u < 0.36) return set(out, 0.7, 0, G.dash), true
    if (Math.abs(v + 0.7) < CH * 0.5 && Math.abs(u - 0.24) < 0.4) return set(out, 0.7, 0, G.dash), true
    if (line(BACK_CARD, u, v, out, 0.6, 0)) return true
    return false
  }

  /** Everything drawn in front of the ground; false where the ground shows. */
  function scene(u: number, v: number, out: CellOut): boolean {
    // The drawing hand and its pencil, frontmost.
    if (u > pu0 && u < pu1 && v > pv0 && v < pv1) {
      if (solid(penFinger, u, v, out, 1, 0.14, 0.055)) return true
      const pd = pencil(u, v)
      if (pd < Math.max(CW, CH)) {
        const k = along(u, v)
        if (k < 0.025 && pd < CH * 0.6) {
          set(out, 1, WHITE, G.at)
          out.w = 1
          return true
        }
        if (line(pencil, u, v, out, 0.95, 0)) return true
        if (pd < 0) {
          if (k < 0.08) return set(out, 0.22, 0, G.dot), true
          if (k > 0.68) return set(out, 0.85, 1, G.hash), true
          // A hexagonal barrel: lit on the upper face, a crease down the middle.
          const c = across(u, v) / 0.036
          if (Math.abs(c) < (CH * 0.35) / 0.036) return set(out, 0.85, 0, G.dash), true
          return set(out, c < 0 ? 0.62 - 0.2 * c : 0.3 - 0.1 * c, 0), true
        }
      }
      if (solid(penHand, u, v, out, 1, 0.12, 0.17)) {
        if (out.g === 0 && penSeams(u, v) < CH * 0.5) {
          grad(penSeams, u, v)
          set(out, 1, 1, stroke(-GY, GX))
        }
        return true
      }
    }

    // The tile, and the hand placing it.
    if (tScale > 0.02 && Math.abs(u - tx) < 0.2 && Math.abs(v - ty) < 0.2 && solid(tile, u, v, out, 1, 0.2, 0.09)) {
      // Its picture: a sun and a hill, cut out of the fill.
      if (out.g === 0) {
        const lu = (u - tx) / tScale
        const lv = (v - ty) / tScale
        const sun = len(lu + 0.04, lv + 0.04) < 0.026
        const hill = Math.abs(lv - (0.045 - 0.03 * Math.sin(lu * 26))) < CH * 0.5 && Math.abs(lu) < 0.085
        if (sun) set(out, 1, 1, G.ring)
        else if (hill) set(out, 1, 1, G.tilde)
      }
      // The tile being placed is the thing being decided: warm.
      out.w = 1
      return true
    }
    if (u < hx + 0.03 && u > hx - 1.9 && v > hy - 0.1 && v < hy + 0.76) {
      if (solid(hand, u, v, out, 0, 0.08, 0.16)) {
        if (out.g === 0 && seams(u, v) < CH * 0.5) {
          grad(seams, u, v)
          set(out, 0.95, 0, stroke(-GY, GX))
        }
        return true
      }
    }

    // The phones. Inside a screen is paper, so the ground stops there.
    if (u < -0.52 || u > 0.74 || v < -0.97 || v > 0.95) return loose(u, v, out)
    if (line(FRONT, u, v, out, 1, WHITE)) return true
    if (FRONT(u, v) < 0) {
      if (!frontScreen(u, v, out)) set(out, 0, 0)
      return true
    }
    if (line(BACK, u, v, out, 0.75, SHADOW * 0.5)) return true
    if (BACK(u, v) < 0) {
      if (!backScreen(u, v, out)) set(out, 0, 0)
      return true
    }

    // A soft shadow under each phone, down and to the right.
    {
      const sh = Math.min(FRONT(u - 0.05, v - 0.06), BACK(u - 0.05, v - 0.06))
      if (sh < 0.03) {
        const k = smooth(0.03, -0.05, sh)
        if (fract((u * 31 + v * 17) * 3) < 0.55) return set(out, 0.16 + 0.16 * k, SHADOW), true
      }
    }

    return loose(u, v, out)
  }

  /** Loose shapes beside the phones, hatched. */
  function loose(u: number, v: number, out: CellOut): boolean {
    if (u > 0.62 && u < 1.26 && v > -0.48 && v < 0.12) {
      const d = arch(u, v)
      if (near(d) || d < 0) {
        if (line(arch, u, v, out, 1, 0)) return true
        if (d < 0) {
          const a = Math.atan2(v + 0.12 - bob * 0.04, u - 0.94)
          hatch(out, a * 3.2, stroke(Math.cos(a), Math.sin(a)))
          return true
        }
      }
    }
    if (u > -1.08 && u < -0.42 && v > 0.36 && v < 0.65) {
      const d = pill(u, v)
      if (near(d) || d < 0) {
        if (line(pill, u, v, out, 1, 0)) return true
        if (d < 0) {
          hatch(out, (u - v) * 7, G.rise)
          return true
        }
      }
    }
    return false
  }

  /** The ground: moving contour lines over drifting glyphs, with the odd
   *  spark in the accent. Busy on purpose; it is meant to be read through
   *  glass, not looked at. */
  function ground(x: number, y: number, t: number, out: CellOut, f: FieldState) {
    const sx = Math.min(gw - 1.001, x / gStep)
    const sy = Math.min(gh - 1.001, y / gStepY)
    const i0 = Math.floor(sx)
    const j0 = Math.floor(sy)
    const ax = sx - i0
    const ay = sy - j0
    const k = j0 * gw + i0
    const w00 = (1 - ax) * (1 - ay)
    const w10 = ax * (1 - ay)
    const w01 = (1 - ax) * ay
    const w11 = ax * ay
    const quiet = gQuiet[k] * w00 + gQuiet[k + 1] * w10 + gQuiet[k + gw] * w01 + gQuiet[k + gw + 1] * w11
    if (quiet > 0.98) return set(out, 0, 0)
    const busy = gBusy[k] * w00 + gBusy[k + 1] * w10 + gBusy[k + gw] * w01 + gBusy[k + gw + 1] * w11
    const field = gField[k] * w00 + gField[k + 1] * w10 + gField[k + gw] * w01 + gField[k + gw + 1] * w11
    const fx = gDx[k] * w00 + gDx[k + 1] * w10 + gDx[k + gw] * w01 + gDx[k + gw + 1] * w11
    const fy = gDy[k] * w00 + gDy[k + 1] * w10 + gDy[k + gw] * w01 + gDy[k + gw + 1] * w11
    // Contours of the field: thin moving lines, drawn along themselves.
    const lv = field * 12
    const slope = len(fx, fy) || 1
    const gap = Math.abs(fract(lv) - 0.5) / (12 * 0.7 * slope)
    let b = 0
    let g = 0
    let a = 0
    if (gap < f.cy * 0.55) {
      b = 0.3 + 0.35 * busy
      g = stroke(-fy, fx)
      // Contours run cyan, brightest under the glass. The tone holds still
      // where the ground does, so a contour only redraws when it moves.
      a = 0.25 + 0.35 * busy
    } else {
      // Between contours: glyphs flickering through the ramp, densest on the
      // rises of the field.
      const ci = Math.floor(x / f.cx)
      const ri = Math.floor(y / f.cy)
      // A little slower than before the colours came in, which pays for them.
      const flick = hash(ci, ri + Math.floor(t * (2.2 + 4 * busy) + hash(ci, ri) * 9))
      const level = smooth(0.3, 0.8, field)
      b = flick < 0.32 + level * 0.36 + busy * 0.4 ? 0.07 + (0.2 + 0.5 * busy) * Math.max(level, busy * 0.85) * flick + 0.12 * busy : 0
      // Low ground sinks to navy, so the field has depth.
      a = field < 0.42 ? SHADOW : 0
      if (flick > 0.993 - busy * 0.012) {
        b = 0.7
        a = 1
        g = G.star
      }
    }
    set(out, b * (1 - quiet), a * (1 - quiet), g)
  }

  // The ground and the layout, once a frame however many pictures are drawing
  // (during a blend the field asks two).
  let frameKey = ""
  function groundFrame(t: number, f: FieldState) {
    const fkey = `${t},${f.cx},${f.cy},${f.aspect},${layout.x},${layout.y},${layout.unit},${JSON.stringify(layout.quiet)},${JSON.stringify(layout.busy)}`
    if (fkey === frameKey) return
    frameKey = fkey
    time = t
    CW = (f.cx * f.aspect) / layout.unit
    CH = f.cy / layout.unit
    bob = Math.sin(t * 0.9)
      // The ground's grid.
      gStep = f.cx * 2
      gStepY = f.cy * 2
      const nw = Math.ceil(1 / gStep) + 2
      const nh = Math.ceil(1 / gStepY) + 2
      if (nw !== gw || nh !== gh) {
        gw = nw
        gh = nh
        gField = new Float32Array(nw * nh)
        gDx = new Float32Array(nw * nh)
        gDy = new Float32Array(nw * nh)
        gQuiet = new Float32Array(nw * nh)
        gBusy = new Float32Array(nw * nh)
        maskFor = ""
      }
      const key = `${layout.x},${layout.y},${layout.unit},${f.aspect},${JSON.stringify(layout.quiet)},${JSON.stringify(layout.busy)}`
      if (key !== maskFor) {
        maskFor = key
        for (let j = 0; j < gh; j++) {
          const y = j * gStepY
          for (let i = 0; i < gw; i++) {
            const x = i * gStep
            let quiet = 0
            for (const r of layout.quiet) {
              const dx = Math.max(r.x0 - x, 0, x - r.x1) * f.aspect
              const dy = Math.max(r.y0 - y, 0, y - r.y1)
              quiet = Math.max(quiet, 1 - smooth(0, 0.05, len(dx, dy)))
            }
            // Calmer around the illustration, so it reads first.
            const iu = ((x - layout.x) * f.aspect) / layout.unit + 0.1
            const iv = (y - layout.y) / layout.unit
            quiet = Math.max(quiet, 0.6 * Math.exp(-(iu * iu * 0.9 + iv * iv * 0.7)))
            let busy = 0
            for (const r of layout.busy) {
              const dx = Math.max(r.x0 - x, 0, x - r.x1) * f.aspect
              const dy = Math.max(r.y0 - y, 0, y - r.y1)
              busy = Math.max(busy, 1 - smooth(0, 0.08, len(dx, dy)))
            }
            gQuiet[j * gw + i] = quiet
            gBusy[j * gw + i] = busy
          }
        }
      }
      const e = 0.004
      for (let j = 0; j < gh; j++) {
        const y = j * gStepY
        for (let i = 0; i < gw; i++) {
          const X = i * gStep * f.aspect
          const n = j * gw + i
          gField[n] = noise(X * 3.2 + t * 0.14, y * 3.2 - t * 0.11) * 0.7 + noise(X * 7 - t * 0.3, y * 7 + t * 0.24) * 0.3
          gDx[n] = (noise((X + e) * 3.2 + t * 0.14, y * 3.2 - t * 0.11) - noise((X - e) * 3.2 + t * 0.14, y * 3.2 - t * 0.11)) / (2 * e)
          gDy[n] = (noise(X * 3.2 + t * 0.14, (y + e) * 3.2 - t * 0.11) - noise(X * 3.2 + t * 0.14, (y - e) * 3.2 - t * 0.11)) / (2 * e)
        }
      }

      type1 = 0.25 + 0.75 * smooth(0.05, 0.3, fract(t / 6))
      type2 = smooth(0.2, 0.42, fract(t / 6))
  }

  function mainFrame(t: number) {
      const k = (t % CYCLE) / CYCLE

      // The tile: held at the screen's edge, carried in, set down, then
      // lifted away for the next go.
      const carry = smooth(0.1, 0.36, k)
      tx = -0.66 + 0.46 * carry
      ty = -0.2 - 0.05 * carry
      tRot = -0.22 * (1 - carry)
      tScale = smooth(0, 0.07, k) * (1 - smooth(0.88, 0.97, k))
      const back = smooth(0.5, 0.7, k) * (1 - smooth(0.9, 1, k))
      hx = tx - 0.12 - 0.3 * back
      hy = ty + 0.01 + 0.04 * back

      // The star: traced along its outline, filled, then cleared.
      drawn = smooth(0.04, 0.58, k)
      fill = smooth(0.6, 0.7, k) * (1 - smooth(0.9, 0.98, k))
      const reach = drawn * STAR_TOTAL
      let i = 0
      while (i < 15 && STAR_LEN[i + 1] < reach) i++
      const w = (reach - STAR_LEN[i]) / (STAR_LEN[i + 1] - STAR_LEN[i] || 1)
      const ox = STAR[i * 2] + (STAR[i * 2 + 2] - STAR[i * 2]) * w
      const oy = STAR[i * 2 + 1] + (STAR[i * 2 + 3] - STAR[i * 2 + 1]) * w
      // Off the page while the star is filled; back on to begin again.
      const lift = smooth(0.58, 0.66, k) * (1 - smooth(0.96, 1, k))
      px = ox + DX * 0.12 * lift + 0.01 * Math.sin(t * 7)
      py = oy + DY * 0.12 * lift + 0.01 * Math.cos(t * 6)

      // The drawing hand's bounds: pencil, palm and the arm off to the right.
      const cx = px + DX * 0.54 + NX * 0.14
      const cy = py + DY * 0.54 + NY * 0.14
      const ex = cx + DX * 0.95 + NX * 0.15
      const ey = cy + DY * 0.95 + NY * 0.15
      pu0 = Math.min(px, cx) - 0.22
      pu1 = Math.max(px + DX * 0.78, ex) + 0.2
      pv0 = Math.min(py, cy) - 0.22
      pv1 = Math.max(py + DY * 0.78, ey) + 0.2

  }

  /** One picture over the shared ground: the cell is the picture's, or the ground's. */
  const picture = (still: number, frame: ((t: number) => void) | null, draw: (u: number, v: number, out: CellOut) => boolean, calm = true): Motif => ({
    still,
    frame: (t, f) => {
      groundFrame(t, f)
      frame?.(t)
    },
    cell: (x, y, t, out, f) => {
      const u = ((x - layout.x) * f.aspect) / layout.unit
      const v = (y - layout.y) / layout.unit
      if (u > -2.8 && u < 2 && v > -1.2 && v < 2 && draw(u, v, out)) return
      ground(x, y, t, out, f)
      // A step picture quiets the ground just round itself, so it reads.
      if (calm) {
        const e = ((u + 0.3) / 1.35) ** 2 + (v / 1.05) ** 2
        if (e < 1) out.b *= 0.3 + 0.7 * smooth(0.45, 1, e)
      }
    },
  })

  const motifs = [picture(4.4, mainFrame, scene, false), ...stepPictures(picture)]
  return { motifs, place: (next) => Object.assign(layout, next) }
}

/* ── A picture for each step ─────────────────────────────────────────────── */

type Picture = (still: number, frame: ((t: number) => void) | null, draw: (u: number, v: number, out: CellOut) => boolean, calm?: boolean) => Motif

const circle = (cx: number, cy: number, r: number): Sd => (u, v) => len(u - cx, v - cy) - r
const box = (cx: number, cy: number, hx: number, hy: number, r = 0.05): Sd => (u, v) => rbox(u - cx, v - cy, hx, hy, r)

/** An outline about two glyphs thick, drawn with the glyph that follows it. */
function bold(sd: Sd, u: number, v: number, out: CellOut, b: number, a: number) {
  const d = sd(u, v)
  if (Math.abs(d) > Math.max(CW, CH) * 1.2) return false
  grad(sd, u, v)
  if (Math.abs(d) > halfCell() * 1.9) return false
  set(out, b, a, stroke(-GY, GX))
  return true
}

/** Text lines in a box: rows of a glyph, as far across as `k`. */
function rows(u: number, v: number, out: CellOut, x0: number, y0: number, w: number, n: number, g: number, a: number) {
  for (let i = 0; i < n; i++) {
    const y = y0 + i * 0.11
    const span = w * (i === n - 1 ? 0.6 : 1)
    if (Math.abs(v - y) < CH * 0.5 && u > x0 && u < x0 + span) return set(out, 0.8, a, g), true
  }
  return false
}

/** A straight stroke about two glyphs thick, for the step pictures' bold lines. */
function wide(u: number, v: number, out: CellOut, ax: number, ay: number, bx: number, by: number, b: number, a: number, dash = 0) {
  const ex = bx - ax
  const ey = by - ay
  const l = len(ex, ey) || 1
  const tol = 0.95 * (Math.abs(ey / l) * CW + Math.abs(ex / l) * CH)
  if (seg(u, v, ax, ay, bx, by) >= tol) return false
  if (dash && fract((((u - ax) * ex + (v - ay) * ey) / l) * dash) > 0.55) return false
  const g = stroke(ex, ey)
  set(out, b, a, g === G.dash ? G.equals : g)
  return true
}

/** Where the step pictures sit: left of the glass, in illustration units. */
const PU0 = -1.5
const PU1 = 0.9
const PV0 = -0.92
const PV1 = 0.95
const inFrame = (u: number, v: number) => u > PU0 && u < PU1 && v > PV0 && v < PV1

function stepPictures(picture: Picture): Motif[] {
  /* 1 · Identify what cannot move: a bridge. Two towers rise and lock; the
     deck is laid out from them, warm at the edge being placed. */
  const TOWERS = [-0.95, 0.35]
  const MID = -0.3
  const HALF = 0.65
  const TOP = -0.78
  const DECK = -0.12
  const DECK_H = 0.045
  const WATER = 0.56
  const SAG = -0.34
  let towerTop = WATER
  let laid = 0
  let strung = 0
  let carX = -9
  let bridgeFade = 1
  let joined = 0
  let bt = 0
  const TOWER_SD: Sd[] = TOWERS.map((x) => (u, v) => rbox(u - x, v - (towerTop + 0.62) / 2, 0.07, Math.max(0.001, (0.62 - towerTop) / 2), 0.02))
  const cableY = (u: number) => TOP + (SAG - TOP) * (1 - ((u - MID) / HALF) ** 2)
  const drawBridge = (u: number, v: number, out: CellOut): boolean => {
    const rose = towerTop < WATER - 0.05
    // Water, rippling, with the towers' reflections.
    if (v > WATER + 0.04) {
      const row = Math.floor((v - WATER) / CH)
      if (rose) {
        for (let i = 0; i < 2; i++) {
          if (Math.abs(u - TOWERS[i] + 0.025 * Math.sin(v * 40 + bt * 3)) < 0.06 && row < 7 && fract(v / CH) > 0.3) return set(out, 0.45 - row * 0.04, 0, G.bar), true
        }
      }
      if (fract(u * 2.6 + bt * 0.35 + row * 0.37) < 0.5 - row * 0.03) return set(out, Math.max(0.15, 0.7 - row * 0.06), row < 2 ? CYAN : SHADOW, G.tilde), true
      return false
    }
    // The towers: the fixed points, set first.
    for (let i = 0; i < 2; i++) {
      if (Math.abs(u - TOWERS[i]) < 0.1 && v > towerTop - 0.05 && solid(TOWER_SD[i], u, v, out, WHITE, 0.3, 0.05)) return true
    }
    // The deck and its truss: the road runs out from each tower.
    const onDeck = u < TOWERS[0] + HALF * laid || u > TOWERS[1] - HALF * laid || (u < TOWERS[0] || u > TOWERS[1])
    if (rose && onDeck && v > DECK - DECK_H && v < DECK + DECK_H + 0.09) {
      const front = Math.min(Math.abs(u - (TOWERS[0] + HALF * laid)), Math.abs(u - (TOWERS[1] - HALF * laid)))
      const warm = laid < 1 && front < 0.09 ? 1 : Math.abs(u - MID) < 0.08 ? joined : 0
      if (v < DECK - DECK_H + CH) set(out, 1, WHITE, G.equals)
      else if (v < DECK + DECK_H) set(out, 0.7, 0, G.hash)
      else set(out, 0.6, CYAN, fract(u / 0.09) < 0.5 ? G.fall : G.rise)
      out.w = warm
      return true
    }
    // A car crossing, once the deck is whole.
    if (Math.abs(u - carX) < 0.09 && v > DECK - DECK_H - 0.09 && v < DECK - DECK_H) {
      if (Math.abs(u - carX) < 0.08 && v > DECK - DECK_H - 0.08) return set(out, 1, WHITE, v > DECK - DECK_H - CH * 1.5 ? G.ring : G.hash), true
    }
    if (strung > 0) {
      // The main cable, strung from the tower tops toward the middle.
      if (u > TOWERS[0] && u < TOWERS[1] && Math.min(u - TOWERS[0], TOWERS[1] - u) < strung * HALF) {
        const y = cableY(u)
        const slope = (-(SAG - TOP) * 2 * (u - MID)) / (HALF * HALF)
        if (Math.abs(v - y) < 0.5 * (CH + Math.abs(slope) * CW) * 1.3) return set(out, 1, CYAN, stroke(1, slope)), true
        // Hangers down to the deck.
        if (v > y + CH && v < DECK - DECK_H && Math.abs(fract((u - MID) / 0.1 + 0.5) - 0.5) * 0.1 < CW * 0.5) return set(out, 0.55, 0, G.bar), true
      }
      // The back stays, down to the banks.
      if (wide(u, v, out, TOWERS[0], TOP, TOWERS[0] - 0.5 * strung, TOP + (DECK - DECK_H - TOP) * strung, 0.9, CYAN)) return true
      if (wide(u, v, out, TOWERS[1], TOP, TOWERS[1] + 0.5 * strung, TOP + (DECK - DECK_H - TOP) * strung, 0.9, CYAN)) return true
    }
    return false
  }
  const fixed = picture(
    4.2,
    (t) => {
      bt = t
      const k = fract(t / 10)
      towerTop = WATER - (WATER - TOP) * smooth(0.02, 0.16, k)
      laid = smooth(0.18, 0.52, k)
      joined = smooth(0.5, 0.53, k) * (1 - smooth(0.58, 0.66, k))
      strung = smooth(0.55, 0.7, k)
      carX = k > 0.72 && k < 0.92 ? PU0 + (PU1 - PU0) * smooth(0.72, 0.92, k) : -9
      bridgeFade = smooth(0, 0.03, k) * (1 - smooth(0.93, 1, k))
    },
    (u, v, out) => {
      if (!inFrame(u, v) || !drawBridge(u, v, out)) return false
      if (v <= WATER + 0.04) out.b *= bridgeFade
      return true
    },
  )

  /* 2 · Map the moving parts: a transit map. Three lines, interchanges, trains
     running; one branch forks off as the edge case, its train warm. */
  type Line = { pts: number[][]; a: number; b: number; dash: number; speed: number; trains: number }
  const LINES: Line[] = [
    { pts: [[-1.45, -0.55], [-0.75, -0.55], [-0.35, -0.15], [0.85, -0.15]], a: WHITE, b: 1, dash: 0, speed: 0.07, trains: 2 },
    { pts: [[-0.95, 0.85], [-0.95, 0.45], [-0.35, -0.15], [-0.35, -0.85]], a: CYAN, b: 1, dash: 0, speed: 0.085, trains: 1 },
    { pts: [[-1.45, 0.45], [0.15, 0.45], [0.55, 0.05], [0.85, 0.05]], a: 0, b: 1, dash: 0, speed: 0.06, trains: 2 },
    { pts: [[0.25, -0.15], [0.55, -0.45], [0.85, -0.45]], a: 0, b: 0.75, dash: 9, speed: 0.11, trains: 1 },
  ]
  const LEGS = LINES.map((l) => {
    const legs: number[][] = []
    let at = 0
    for (let i = 0; i + 1 < l.pts.length; i++) {
      const [ax, ay] = l.pts[i]
      const [bx, by] = l.pts[i + 1]
      const d = len(bx - ax, by - ay)
      legs.push([ax, ay, bx, by, at, d, Math.min(ax, bx) - 0.06, Math.max(ax, bx) + 0.06, Math.min(ay, by) - 0.06, Math.max(ay, by) + 0.06])
      at += d
    }
    return { legs, total: at }
  })
  const STATIONS = [[-1.45, -0.55], [-1.1, -0.55], [-0.35, -0.15], [0.05, -0.15], [0.85, -0.15], [-0.95, 0.85], [-0.95, 0.45], [-0.35, -0.55], [-0.35, -0.85], [-1.45, 0.45], [-0.45, 0.45], [0.15, 0.45], [0.85, 0.05], [0.85, -0.45]]
  const INTERCHANGE = [2, 6]
  const STATION_SD = STATIONS.map(([x, y], i) => circle(x, y, INTERCHANGE.includes(i) ? 0.085 : 0.055))
  // Each train: x, y, and its direction, set each frame.
  const trains: { line: number; x: number; y: number; dx: number; dy: number }[] = []
  LINES.forEach((l, i) => {
    for (let k = 0; k < l.trains; k++) trains.push({ line: i, x: 0, y: 0, dx: 1, dy: 0 })
  })
  const pointAt = (li: number, s: number, tr: { x: number; y: number; dx: number; dy: number }) => {
    const { legs, total } = LEGS[li]
    const at = s * total
    for (const [ax, ay, bx, by, from, d] of legs) {
      if (at <= from + d || from + d >= total - 1e-6) {
        const e = Math.min(1, Math.max(0, (at - from) / d))
        tr.x = ax + (bx - ax) * e
        tr.y = ay + (by - ay) * e
        tr.dx = (bx - ax) / d
        tr.dy = (by - ay) / d
        return
      }
    }
  }
  const drawMap = (u: number, v: number, out: CellOut): boolean => {
    // Trains first: small capsules along the track.
    for (const tr of trains) {
      if (Math.abs(u - tr.x) > 0.1 || Math.abs(v - tr.y) > 0.1) continue
      const d = seg(u, v, tr.x - tr.dx * 0.055, tr.y - tr.dy * 0.055, tr.x + tr.dx * 0.055, tr.y + tr.dy * 0.055)
      if (d < 0.045) {
        set(out, 1, WHITE, d < 0.02 ? G.hash : G.at)
        out.w = tr.line === 3 ? 1 : 0
        return true
      }
    }
    for (let i = 0; i < STATIONS.length; i++) {
      const [x, y] = STATIONS[i]
      if (Math.abs(u - x) > 0.12 || Math.abs(v - y) > 0.12) continue
      const sd = STATION_SD[i]
      if (line(sd, u, v, out, 1, WHITE)) return true
      if (sd(u, v) < 0) return set(out, INTERCHANGE.includes(i) ? 0.9 : 0, INTERCHANGE.includes(i) ? CYAN : 0, G.ring), true
    }
    for (let li = 0; li < LINES.length; li++) {
      const l = LINES[li]
      for (const [ax, ay, bx, by, , , u0, u1, v0, v1] of LEGS[li].legs) {
        if (u < u0 || u > u1 || v < v0 || v > v1) continue
        if (wide(u, v, out, ax, ay, bx, by, l.b, l.a, l.dash)) return true
      }
    }
    return false
  }
  const flow = picture(
    2.5,
    (t) => {
      let n = 0
      LINES.forEach((l, li) => {
        for (let k = 0; k < l.trains; k++) {
          // Back and forth along the line, easing into each end.
          const p = fract(t * l.speed + k / l.trains + li * 0.17)
          pointAt(li, smooth(0, 1, 1 - Math.abs(2 * p - 1)), trains[n++])
        }
      })
    },
    (u, v, out) => inFrame(u, v) && drawMap(u, v, out),
  )

  /* 3 · Choose the smallest proof: a full screen of features dissolves to
     the one button that matters; a cursor presses it and it lights. */
  let gone = 0
  let frameGone = 0
  let shown = 1
  let lit = 0
  let press = 0
  let ring = -1
  let cuX = 9
  let cuY = 9
  const WIN = box(-0.3, 0, 1.12, 0.84, 0.06)
  const CARDS: Sd[] = []
  const CARD_AT: number[][] = []
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      CARD_AT.push([-0.67 + c * 0.52, -0.38 + r * 0.42])
      CARDS.push(box(-0.67 + c * 0.52, -0.38 + r * 0.42, 0.23, 0.17, 0.04))
    }
  }
  const BTN_X = -0.15
  const BTN_Y = 0.56
  const BUTTON: Sd = (u, v) => rbox(u - BTN_X, v - BTN_Y, 0.24 * (1 - 0.06 * press), 0.08 * (1 - 0.06 * press), 0.08)
  const keep = (u: number, v: number, at: number) => hash(Math.floor(u / CW), Math.floor(v / CH) + 7) * 0.95 + 0.03 > at
  const drawCursor = (u: number, v: number, out: CellOut) => {
    const x = u - cuX
    const y = v - cuY
    if (x < -0.03 || x > 0.22 || y < -0.03 || y > 0.38) return false
    if (wide(u, v, out, cuX + 0.07, cuY + 0.2, cuX + 0.14, cuY + 0.34, 1, WHITE)) return true
    const inside = x >= 0 && y >= x && y <= 0.27 - 0.42 * x
    const edge = Math.min(Math.abs(x), Math.abs(y - x) * Math.SQRT1_2, Math.abs(y - 0.27 + 0.42 * x) * 0.92)
    if (edge < Math.max(CW, CH) * 0.6 && (inside || edge < CW * 0.5)) return set(out, 1, WHITE, x < CW ? G.bar : G.fall), true
    if (inside) return set(out, 0.55, SHADOW, G.hash), true
    return false
  }
  const drawScreen = (u: number, v: number, out: CellOut): boolean => {
    if (drawCursor(u, v, out)) return true
    // The button: the one thing kept.
    if (Math.abs(u - BTN_X) < 0.3 && Math.abs(v - BTN_Y) < 0.13) {
      if (bold(BUTTON, u, v, out, 1, WHITE)) return (out.w = lit), true
      if (BUTTON(u, v) < 0) {
        if (Math.abs(v - BTN_Y) < CH * 0.5 && Math.abs(u - BTN_X) < 0.12) return set(out, 1, WHITE, G.equals), (out.w = lit), true
        return set(out, lit * 0.35, WHITE, G.hash), (out.w = lit), true
      }
    }
    // The press, rippling out.
    if (ring >= 0 && Math.abs(BUTTON(u, v) - ring) < Math.max(CW, CH) * 0.5) return set(out, 0.7 * (1 - ring / 0.3), CYAN, G.dot), true
    if (!keep(u, v, gone) || shown <= 0) return false
    if (content(u, v, out)) return true
    // Inside the window, empty space stays empty until it dissolves.
    if (WIN(u, v) < 0) return set(out, 0, 0), true
    return false
  }
  const content = (u: number, v: number, out: CellOut): boolean => {
    const b = shown
    // The window and its title bar.
    if (keep(u, v, frameGone) && bold(WIN, u, v, out, b, WHITE)) return true
    if (WIN(u, v) > 0) return false
    if (Math.abs(v + 0.72) < CH * 0.5) {
      for (let i = 0; i < 3; i++) if (Math.abs(u - (-1.3 + i * 0.07)) < CW * 0.5) return set(out, b, i ? 0 : CYAN, G.ring), true
    }
    if (Math.abs(v + 0.64) < CH * 0.5) return set(out, 0.6 * b, 0, G.dash), true
    // A sidebar of links.
    if (u < -1.0) {
      if (Math.abs(u + 1.0) < CW * 0.5) return set(out, 0.5 * b, SHADOW, G.bar), true
      for (let i = 0; i < 9; i++) {
        const y = -0.52 + i * 0.13
        if (Math.abs(v - y) < CH * 0.5 && u > -1.32 && u < -1.32 + (i % 3 === 1 ? 0.18 : 0.24)) return set(out, (i === 2 ? 1 : 0.6) * b, i === 2 ? CYAN : 0, G.dash), true
      }
      return false
    }
    // Cards: text, a chart, a toggle.
    for (let i = 0; i < CARDS.length; i++) {
      const [x, y] = CARD_AT[i]
      if (Math.abs(u - x) > 0.26 || Math.abs(v - y) > 0.2) continue
      if (line(CARDS[i], u, v, out, 0.85 * b, i % 2 ? CYAN : 0)) return true
      if (CARDS[i](u, v) >= 0) continue
      if (i === 1 || i === 3) {
        const bar = Math.floor((u - x + 0.18) / 0.06)
        const h = 0.06 + 0.2 * hash(bar, i)
        if (bar >= 0 && bar < 6 && fract((u - x + 0.18) / 0.06) < 0.6 && v > y + 0.12 - h && v < y + 0.12) return set(out, 0.7 * b, i === 1 ? CYAN : 0, G.hash), true
        return false
      }
      return rows(u, v, out, x - 0.17, y - 0.08, 0.34, 3, i === 4 ? G.tilde : G.dash, 0) && ((out.b *= b), true)
    }
    if (rows(u, v, out, -0.9, 0.3, 1.5, 2, G.dash, 0)) return (out.b *= 0.7 * b), true
    return false
  }
  const proof = picture(
    6.6,
    (t) => {
      const k = fract(t / 9)
      shown = smooth(0, 0.05, k)
      gone = smooth(0.12, 0.45, k)
      frameGone = smooth(0.3, 0.52, k)
      const inK = smooth(0.52, 0.68, k)
      cuX = 0.75 + (BTN_X + 0.05 - 0.75) * inK
      cuY = 0.98 + (BTN_Y + 0.02 - 0.98) * inK
      if (k > 0.9) cuY = 9
      press = smooth(0.69, 0.71, k) * (1 - smooth(0.72, 0.75, k))
      lit = smooth(0.7, 0.73, k) * (1 - smooth(0.94, 1, k))
      ring = k > 0.71 && k < 0.84 ? 0.3 * smooth(0.71, 0.84, k) : -1
    },
    (u, v, out) => inFrame(u, v) && drawScreen(u, v, out),
  )

  /* 4 · Prototype the risk: a wind tunnel. Air streams past a form that
     firms up from a sketch into a solid; once it is real, the one place the
     flow breaks up shows, warm. */
  const BX = -0.45
  const BR = 0.34
  const BR2 = BR * BR
  const BODY = circle(BX, 0, BR)
  let ft = 0
  let sketch = 1
  let wire = 0
  let real = 0
  const drawTunnel = (u: number, v: number, out: CellOut): boolean => {
    // The tunnel's walls.
    if (Math.abs(Math.abs(v) - 0.86) < CH * 0.5) return set(out, 0.55, 0, fract(u * 5) < 0.12 ? G.plus : G.equals), true
    if (Math.abs(v) > 0.86) return false
    const x = u - BX
    const y = v
    const r2 = x * x + y * y
    // The form: sketched, then wired, then solid.
    if (r2 < (BR + 0.06) * (BR + 0.06)) {
      if (real > 0.5) {
        if (solid(BODY, u, v, out, WHITE, 0.22, 0.12)) return true
      } else {
        const ang = Math.atan2(y, x)
        const wob = sketch * 0.025 * Math.sin(ang * 7 + 1.3)
        const d = Math.sqrt(r2) - BR - wob
        if (Math.abs(d) < Math.max(CW, CH) * (wire > 0.5 ? 0.9 : 0.6)) {
          if (wire <= 0.5 && fract(ang * 1.9) > 0.78) return set(out, 0, 0), true
          grad(BODY, u, v)
          return set(out, wire > 0.5 ? 1 : 0.75, wire > 0.5 ? CYAN : 0, stroke(-GY, GX)), true
        }
        if (d < 0) {
          // Construction lines while it is being worked out.
          if (Math.abs(x) < CW * 0.5 || Math.abs(y) < CH * 0.5) return set(out, 0.45, 0, Math.abs(x) < CW * 0.5 ? G.bar : G.dash), true
          if (wire > 0.5 && Math.abs(Math.sqrt(r2) - BR * 0.6) < CH * 0.5) return set(out, 0.5, CYAN, G.dot), true
          return set(out, 0, 0), true
        }
      }
    }
    // The wake: where the flow breaks up, once the form is real.
    const behind = x - BR * 0.6
    if (real > 0 && behind > 0 && behind < 0.95 && Math.abs(y) < BR * (0.85 + behind * 0.5)) {
      const h = hash(Math.floor(u / CW) + Math.floor(ft * 9) * 7.1, Math.floor(v / CH))
      const fade = 1 - behind / 0.95
      if (h < 0.5 * fade + 0.08) {
        const g = h < 0.12 ? G.tilde : h < 0.24 ? G.rise : h < 0.36 ? G.fall : G.star
        set(out, (0.55 + 0.45 * fade) * real, WHITE, g)
        out.w = real * fade
        return true
      }
      if (real > 0.5) return set(out, 0, 0), true
    }
    // The streamlines of flow past a cylinder, with pulses riding them.
    const q = BR2 / (r2 || 1e-6)
    const psi = y * (1 - q)
    const r4 = r2 * r2 || 1e-6
    const px = (2 * BR2 * x * y) / r4
    const py = 1 - (BR2 * (x * x - y * y)) / r4
    const gl = len(px, py) || 1
    const S = 0.115
    const gap = (Math.abs(fract(psi / S + 0.5) - 0.5) * S) / gl
    if (gap < 0.5 * (Math.abs(px / gl) * CW + Math.abs(py / gl) * CH) * 1.1) {
      const phi = x * (1 + q)
      const pulse = fract(phi * 1.7 - ft * 0.9 + Math.floor(psi / S + 0.5) * 0.23)
      const hot = pulse < 0.16
      return set(out, hot ? 1 : 0.55, hot ? WHITE : pulse < 0.32 ? CYAN : 0, stroke(py, -px)), true
    }
    return false
  }
  const risk = picture(
    7.2,
    (t) => {
      ft = t
      const k = fract(t / 9)
      sketch = 1 - smooth(0.25, 0.33, k)
      wire = smooth(0.3, 0.34, k)
      real = smooth(0.55, 0.6, k) * (1 - smooth(0.95, 1, k))
    },
    (u, v, out) => inFrame(u, v) && drawTunnel(u, v, out),
  )

  /* 5 · Make alignment concrete: compass needles pointing every which way
     swing round until they all point one way; the last to settle is warm. */
  const NCOLS = 6
  const NROWS = 4
  const NSX = 0.38
  const NSY = 0.42
  const NX0 = -1.3
  const NY0 = -0.63
  const NEEDLES = NCOLS * NROWS
  const start = Float32Array.from({ length: NEEDLES }, (_, i) => hash(i, 1.3) * Math.PI * 2)
  const delay = Float32Array.from({ length: NEEDLES }, (_, i) => hash(i, 2.7) * 0.32)
  let lastOne = 0
  for (let i = 1; i < NEEDLES; i++) if (delay[i] > delay[lastOne]) lastOne = i
  const angle = new Float32Array(NEEDLES)
  const settled = new Float32Array(NEEDLES)
  let aligned = 0
  const TARGET = -0.32
  const drawNeedles = (u: number, v: number, out: CellOut): boolean => {
    const c = Math.round((u - NX0) / NSX)
    const r = Math.round((v - NY0) / NSY)
    if (c < 0 || c >= NCOLS || r < 0 || r >= NROWS) return false
    const i = r * NCOLS + c
    const du = u - (NX0 + c * NSX)
    const dv = v - (NY0 + r * NSY)
    const rr = len(du, dv)
    if (rr > 0.2) return false
    if (Math.abs(du) < CW * 0.5 && Math.abs(dv) < CH * 0.5) return set(out, 1, WHITE, G.ring), true
    const co = Math.cos(angle[i])
    const si = Math.sin(angle[i])
    const along = du * co + dv * si
    const across = -du * si + dv * co
    const L = 0.15
    if (Math.abs(along) < L) {
      const tol = 0.5 * (Math.abs(co) * CH + Math.abs(si) * CW) + 0.022 * (1 - Math.abs(along) / L)
      if (Math.abs(across) < tol) {
        const head = along > 0
        const warm = i === lastOne ? 1 : 0
        set(out, head ? 1 : 0.6, head ? WHITE : warm ? WHITE : 0, stroke(co, si))
        if (head && along > L - Math.max(CW, CH)) out.g = G.at
        out.w = head ? warm : 0
        if (head && !warm) out.b = 0.75 + 0.25 * aligned
        return true
      }
    }
    // The dial round each needle.
    if (Math.abs(rr - 0.18) < 0.5 * (Math.abs(du / rr) * CW + Math.abs(dv / rr) * CH)) {
      const tick = fract((Math.atan2(dv, du) / (Math.PI * 2)) * 12 + 0.5) < 0.2
      return set(out, tick ? 0.7 : 0.35 + 0.35 * aligned * settled[i], tick ? CYAN : SHADOW, tick ? G.plus : stroke(-dv, du)), true
    }
    return false
  }
  const agree = picture(
    6.2,
    (t) => {
      const k = fract(t / 9)
      const back = smooth(0.9, 1, k)
      let all = 0
      for (let i = 0; i < NEEDLES; i++) {
        const s = smooth(0.08 + delay[i], 0.26 + delay[i], k) * (1 - back)
        settled[i] = s
        all += s
        // The shortest way round to the shared heading.
        let d = TARGET - start[i]
        d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2
        const jitter = 0.5 * Math.sin(t * (1.6 + hash(i, 4) * 1.6) + i) * (1 - s)
        // A small overshoot as each one lands.
        const over = 0.12 * Math.sin(s * Math.PI) * (s < 1 ? 1 : 0)
        angle[i] = start[i] + d * s + jitter + over
      }
      aligned = smooth(0.85, 1, all / NEEDLES)
    },
    (u, v, out) => inFrame(u, v) && drawNeedles(u, v, out),
  )

  /* 6 · Systematise what works: a crystal. One warm cell repeats outward
     into a regular lattice that grows to fill the space. */
  const S6 = 0.17
  const H6 = 0.15
  const SEED_X = -0.3
  const SEED_Y = 0
  const MAXR = 6
  const DIAG = len(S6 / 2, H6)
  let grow = 0
  let crystalFade = 1
  let ct = 0
  const reach = (i: number, j: number) => (Math.abs(i) + Math.abs(j) + Math.abs(i + j)) / 2 + (i || j ? hash(i, j) * 0.7 : 0)
  // How long ago a node joined, in rings; negative while it hasn't.
  const age = (i: number, j: number) => ((Math.abs(i) + Math.abs(j) + Math.abs(i + j)) / 2 > MAXR ? -1 : grow - reach(i, j))
  const tone = (out: CellOut, ag: number, b: number, g: number, i: number, j: number) => {
    const shimmer = 0.85 + 0.15 * Math.sin(ct * 3 + i * 1.7 + j * 2.3)
    if (i === 0 && j === 0) return set(out, 1, WHITE, g), (out.w = 1), true
    if (ag < 0.8) return set(out, b, WHITE, g), (out.w = 1 - ag / 0.8), true
    set(out, b * shimmer, ag < 2 ? WHITE : ag < 3.5 ? CYAN : 0, g)
    return true
  }
  const drawCrystal = (u: number, v: number, out: CellOut): boolean => {
    const x = u - SEED_X
    const y = v - SEED_Y
    const jf = y / H6
    const iF = (x - jf * (S6 / 2)) / S6
    // The nearest node, by rounding in cube coordinates.
    let i = Math.round(iF)
    let j = Math.round(jf)
    const kk = Math.round(-iF - jf)
    const di = Math.abs(i - iF)
    const dj = Math.abs(j - jf)
    const dk = Math.abs(kk + iF + jf)
    if (di > dj && di > dk) i = -j - kk
    else if (dj > dk) j = -i - kk
    // The node itself.
    const nx = i * S6 + j * (S6 / 2)
    const ny = j * H6
    const nd = len(x - nx, y - ny)
    if (nd < 0.045) {
      const ag = age(i, j)
      if (ag < 0) return false
      return tone(out, ag, 1, nd < Math.min(CW, CH) * 0.7 ? (i || j ? G.ring : G.at) : G.hash, i, j)
    }
    // Bonds, along the lattice's three directions.
    const dh = Math.abs(jf - j) * H6
    if (dh < CH * 0.5) {
      const i0 = Math.floor((x - j * (S6 / 2)) / S6)
      const ag = Math.min(age(i0, j), age(i0 + 1, j))
      if (ag >= 0) return tone(out, ag, 0.7, G.dash, i0, j)
    }
    const k1 = iF - Math.round(iF)
    const tol = 0.5 * ((H6 / DIAG) * CW + (S6 / 2 / DIAG) * CH)
    if (Math.abs(k1) * ((S6 * H6) / DIAG) < tol) {
      const ii = Math.round(iF)
      const j0 = Math.floor(jf)
      const ag = Math.min(age(ii, j0), age(ii, j0 + 1))
      if (ag >= 0) return tone(out, ag, 0.7, G.fall, ii, j0)
    }
    const s2 = iF + jf
    const k2 = s2 - Math.round(s2)
    if (Math.abs(k2) * ((S6 * H6) / DIAG) < tol) {
      const m = Math.round(s2)
      const j0 = Math.floor(jf)
      const ag = Math.min(age(m - j0, j0), age(m - j0 - 1, j0 + 1))
      if (ag >= 0) return tone(out, ag, 0.7, G.rise, m - j0, j0)
    }
    return false
  }
  const system = picture(
    7.6,
    (t) => {
      ct = t
      const k = fract(t / 10)
      grow = (MAXR + 1) * smooth(0.03, 0.8, k)
      crystalFade = 1 - smooth(0.92, 1, k)
    },
    (u, v, out) => {
      if (!inFrame(u, v) || !drawCrystal(u, v, out)) return false
      out.b *= crystalFade
      return true
    },
  )

  return [fixed, flow, proof, risk, agree, system]
}
