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
export const TONES = ["#1620A6", "#9AA3FF", "#5CF0FF", "#FFFFFF"]
export const TONE_FLOOR = -0.5
/** The warm spark: only on the thing being moved or decided. */
export const SPARK = "#FFB23E"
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

const CYCLE = 10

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
    const lv = field * 9
    const slope = len(fx, fy) || 1
    const gap = Math.abs(fract(lv) - 0.5) / (9 * 0.7 * slope)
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
      b = flick < 0.22 + level * 0.36 + busy * 0.45 ? 0.07 + (0.2 + 0.5 * busy) * Math.max(level, busy * 0.85) * flick + 0.12 * busy : 0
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
          gField[n] = noise(X * 3.2 + t * 0.09, y * 3.2 - t * 0.07) * 0.7 + noise(X * 7 - t * 0.2, y * 7 + t * 0.15) * 0.3
          gDx[n] = (noise((X + e) * 3.2 + t * 0.09, y * 3.2 - t * 0.07) - noise((X - e) * 3.2 + t * 0.09, y * 3.2 - t * 0.07)) / (2 * e)
          gDy[n] = (noise(X * 3.2 + t * 0.09, (y + e) * 3.2 - t * 0.07) - noise(X * 3.2 + t * 0.09, (y - e) * 3.2 - t * 0.07)) / (2 * e)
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
  const picture = (still: number, frame: ((t: number) => void) | null, draw: (u: number, v: number, out: CellOut) => boolean): Motif => ({
    still,
    frame: (t, f) => {
      groundFrame(t, f)
      frame?.(t)
    },
    cell: (x, y, t, out, f) => {
      const u = ((x - layout.x) * f.aspect) / layout.unit
      const v = (y - layout.y) / layout.unit
      if (!(u > -2.8 && u < 2 && v > -1.2 && v < 2 && draw(u, v, out))) ground(x, y, t, out, f)
    },
  })

  const motifs = [picture(4.4, mainFrame, scene), ...stepPictures(picture)]
  return { motifs, place: (next) => Object.assign(layout, next) }
}

/* ── A picture for each step ─────────────────────────────────────────────── */

type Picture = (still: number, frame: ((t: number) => void) | null, draw: (u: number, v: number, out: CellOut) => boolean) => Motif

const circle = (cx: number, cy: number, r: number): Sd => (u, v) => len(u - cx, v - cy) - r
const box = (cx: number, cy: number, hx: number, hy: number, r = 0.05): Sd => (u, v) => rbox(u - cx, v - cy, hx, hy, r)
const diamond = (cx: number, cy: number, h: number): Sd => (u, v) => (Math.abs(u - cx) + Math.abs(v - cy) - h) * Math.SQRT1_2

/** A straight stroke one glyph thick from (ax, ay) to (bx, by). */
function rule(u: number, v: number, out: CellOut, ax: number, ay: number, bx: number, by: number, b: number, a: number, dash = 0) {
  const ex = bx - ax
  const ey = by - ay
  const l = len(ex, ey) || 1
  const tol = 0.5 * (Math.abs(ey / l) * CW + Math.abs(ex / l) * CH)
  if (seg(u, v, ax, ay, bx, by) >= tol) return false
  if (dash && fract((((u - ax) * ex + (v - ay) * ey) / l) * dash) > 0.55) return false
  set(out, b, a, stroke(ex, ey))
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

function stepPictures(picture: Picture): Motif[] {
  // 1 · Identify what cannot move: three fixed pins, tiles drifting round them.
  const PINS = [[-0.62, -0.42], [0.42, -0.55], [0.12, 0.5]] as const
  const TILE_HOME = [[-0.2, -0.1], [0.62, 0.05], [-0.72, 0.28], [0.3, -0.05], [-0.3, 0.62], [0.78, 0.58]] as const
  const tiles = TILE_HOME.map(() => [0, 0])
  const BOARD = box(0.05, 0, 1.08, 0.86, 0.1)
  const PIN_SHAPES = PINS.map(([px, py]) => circle(px, py, 0.1))
  // Each tile's outline, reading its centre from `tiles`.
  const TILE_SHAPES: Sd[] = tiles.map((c) => (u, v) => rbox(u - c[0], v - c[1], 0.12, 0.12, 0.03))
  const fixed = picture(
    3,
    (t) => {
      TILE_HOME.forEach(([hx, hy], i) => {
        let x = hx + 0.13 * Math.sin(t * 0.55 + i * 1.9)
        let y = hy + 0.1 * Math.cos(t * 0.47 + i * 2.3)
        // Tiles move round the pins, never through them.
        for (const [px, py] of PINS) {
          const d = len(x - px, y - py)
          if (d < 0.3) {
            x = px + ((x - px) / (d || 1)) * 0.3
            y = py + ((y - py) / (d || 1)) * 0.3
          }
        }
        tiles[i][0] = x
        tiles[i][1] = y
      })
    },
    (u, v, out) => {
      if (u < -1.2 || u > 1.25 || v < -0.95 || v > 0.95) return false
      for (let i = 0; i < PINS.length; i++) {
        const [px, py] = PINS[i]
        if (Math.abs(u - px) < 0.16 && Math.abs(v - py) < 0.16) {
          if (Math.abs(u - px) < CW * 0.5 && Math.abs(v - py) < CH * 0.5) return set(out, 1, WHITE, G.plus), (out.w = 1), true
          if (solid(PIN_SHAPES[i], u, v, out, WHITE, 0.3, 0.1)) return (out.w = 1), true
        }
      }
      for (let i = 0; i < tiles.length; i++) {
        const [tx, ty] = tiles[i]
        if (Math.abs(u - tx) > 0.16 || Math.abs(v - ty) > 0.16) continue
        const sd = TILE_SHAPES[i]
        if (line(sd, u, v, out, 0.95, CYAN)) return true
        if (sd(u, v) < 0) {
          if (fract((u - v) * 9) < 0.34) return set(out, 0.6, 0, G.rise), true
          return set(out, 0, 0), true
        }
      }
      // The board the pins hold.
      if (line(BOARD, u, v, out, 0.5, SHADOW)) return true
      return false
    },
  )

  // 2 · Map the moving parts: a flow of steps with one branch, a dot running it.
  const NODES = [[-0.92, -0.45], [-0.18, -0.45], [0.58, -0.45], [0.58, 0.42], [-0.18, 0.42]] as const
  const RUN = [0, 1, 2, 3] // the main path
  const dot = [0, 0]
  const branch = [0, 0]
  // Steps: a start pill, three screens, and the edge case as a diamond.
  const shapes: Sd[] = [box(NODES[0][0], NODES[0][1], 0.2, 0.09, 0.09), box(NODES[1][0], NODES[1][1], 0.24, 0.17), box(NODES[2][0], NODES[2][1], 0.24, 0.17), box(NODES[3][0], NODES[3][1], 0.24, 0.17), diamond(NODES[4][0], NODES[4][1], 0.2)]
  const DOT: Sd = (u, v) => len(u - dot[0], v - dot[1]) - 0.065
  const BRANCH: Sd = (u, v) => len(u - branch[0], v - branch[1]) - 0.045
  const flow = picture(
    2.2,
    (t) => {
      const k = fract(t / 6) * (RUN.length - 1)
      const i = Math.floor(k)
      const e = smooth(0.15, 0.85, k - i)
      const [ax, ay] = NODES[RUN[i]]
      const [bx, by] = NODES[RUN[i + 1]]
      dot[0] = ax + (bx - ax) * e
      dot[1] = ay + (by - ay) * e
      const kb = smooth(0.1, 0.9, fract(t / 6 + 0.5))
      branch[0] = NODES[1][0]
      branch[1] = NODES[1][1] + (NODES[4][1] - NODES[1][1]) * kb
    },
    (u, v, out) => {
      if (u < -1.25 || u > 1.05 || v < -0.8 || v > 0.78) return false
      if (Math.abs(u - dot[0]) < 0.1 && Math.abs(v - dot[1]) < 0.1 && solid(DOT, u, v, out, WHITE, 0.5, 0.07))
        return (out.w = 1), true
      if (Math.abs(u - branch[0]) < 0.08 && Math.abs(v - branch[1]) < 0.08 && solid(BRANCH, u, v, out, CYAN, 0.5, 0.05))
        return true
      for (let i = 0; i < shapes.length; i++) {
        const [nx, ny] = NODES[i]
        if (Math.abs(u - nx) > 0.3 || Math.abs(v - ny) > 0.25) continue
        if (line(shapes[i], u, v, out, 1, i === 4 ? CYAN : WHITE)) return true
        if (shapes[i](u, v) < 0) {
          if (i > 0 && i < 4 && rows(u, v, out, nx - 0.16, ny - 0.07, 0.32, 2, G.dash, 0)) return true
          if (i === 4 && Math.abs(u - nx) < CW * 0.5 && Math.abs(v - ny) < CH * 0.5) return set(out, 1, CYAN, G.caret), true
          return set(out, 0, 0), true
        }
      }
      // The links between them; the branch dashed.
      if (rule(u, v, out, -0.72, -0.45, -0.42, -0.45, 0.75, 0)) return true
      if (rule(u, v, out, 0.06, -0.45, 0.34, -0.45, 0.75, 0)) return true
      if (rule(u, v, out, 0.58, -0.28, 0.58, 0.25, 0.75, 0)) return true
      if (rule(u, v, out, -0.18, -0.28, -0.18, 0.22, 0.75, CYAN, 14)) return true
      if (rule(u, v, out, 0.02, 0.42, 0.34, 0.42, 0.75, CYAN, 14)) return true
      return false
    },
  )

  // 3 · Choose the smallest proof: nested frames give way to one small block.
  let phase = 0
  const SIZES = [0.86, 0.64, 0.46, 0.31, 0.15]
  const FRAMES = SIZES.map((z, i) => box(0.05, 0, z * 1.25, z, i === SIZES.length - 1 ? 0.04 : 0.05 + i * 0.01))
  const proof = picture(
    6.5,
    (t) => {
      phase = fract(t / 8)
    },
    (u, v, out) => {
      const cu = u - 0.05
      if (Math.abs(cu) > 1.3 || Math.abs(v) > 0.95) return false
      const last = SIZES.length - 1
      const done = smooth(0.55, 0.68, phase) * (1 - smooth(0.93, 1, phase))
      const sd = FRAMES[last]
      if (sd(u, v) < Math.max(CW, CH)) {
        // A tick on the block once it is chosen.
        if (done > 0.5 && (rule(u, v, out, -0.03, 0, 0.02, 0.07, 1, WHITE) || rule(u, v, out, 0.02, 0.07, 0.13, -0.07, 1, WHITE))) return true
        if (solid(sd, u, v, out, WHITE, 0.2 + 0.3 * done, 0.08)) return (out.w = done), true
      }
      for (let i = last - 1; i >= 0; i--) {
        const gone = smooth(0.08 + (last - 1 - i) * 0.1, 0.18 + (last - 1 - i) * 0.1, phase) * (1 - smooth(0.93, 1, phase))
        const b = 0.9 * (1 - gone) + 0.45 * gone
        if (line(FRAMES[i], u, v, out, b, gone > 0.5 ? SHADOW : i % 2 ? CYAN : 0)) {
          if (gone > 0.5 && fract((u + v) * 10) > 0.45) set(out, 0, 0)
          return true
        }
      }
      return false
    },
  )

  // 4 · Prototype the risk: sketch, wireframe, then a phone; the risky control pulses.
  let pulse = 0
  const PHONES = [-1.05, -0.2, 0.65]
  const P_FRAME = PHONES.map((cx) => box(cx, 0, 0.3, 0.62, 0.08))
  const P_BTN = PHONES.map((cx) => box(cx, 0.3, 0.16, 0.06, 0.06))
  const P_CARD = PHONES.map((cx) => box(cx, -0.3, 0.22, 0.14, 0.02))
  const P_LIT = box(PHONES[2], -0.3, 0.22, 0.14, 0.04)
  const WOB = (u: number, v: number) => P_FRAME[0](u + 0.015 * Math.sin(v * 23), v + 0.015 * Math.sin(u * 19))
  // The risky control grows with the pulse.
  const RISKY: Sd = (u, v) => rbox(u - PHONES[2], v - 0.3, 0.16 + 0.015 * pulse, 0.06 + 0.01 * pulse, 0.07)
  const risk = picture(
    1.4,
    (t) => {
      pulse = 0.5 + 0.5 * Math.sin(t * 3.2)
    },
    (u, v, out) => {
      if (u < -1.4 || u > 1 || v < -0.72 || v > 0.72) return false
      for (let p = 0; p < 3; p++) {
        const cx = PHONES[p]
        if (Math.abs(u - cx) > 0.34) continue
        const frame = P_FRAME[p]
        if (p === 0) {
          // A sketch: a wobbly, broken outline and scribbled lines.
          if (line(WOB, u, v, out, 0.7, 0)) {
            if (fract((u * 3 + v) * 6) > 0.8) set(out, 0, 0)
            return true
          }
          if (frame(u, v) < 0) {
            if (rows(u, v, out, cx - 0.2, -0.38, 0.4, 4, G.tilde, 0)) return true
            if (line(P_BTN[0], u, v, out, 0.6, 0)) return true
            return set(out, 0, 0), true
          }
        } else if (p === 1) {
          // A wireframe: boxes where things will go.
          if (line(frame, u, v, out, 0.9, CYAN)) return true
          if (frame(u, v) < 0) {
            if (line(P_CARD[1], u, v, out, 0.75, CYAN)) return true
            if (P_CARD[1](u, v) < 0) return rule(u, v, out, cx - 0.2, -0.43, cx + 0.2, -0.17, 0.5, 0) || (set(out, 0, 0), true)
            if (rows(u, v, out, cx - 0.22, -0.05, 0.44, 2, G.equals, 0)) return true
            if (line(P_BTN[1], u, v, out, 0.8, CYAN)) return true
            return set(out, 0, 0), true
          }
        } else {
          // The real thing: lit, with the risky control warm and pulsing.
          if (line(frame, u, v, out, 1, WHITE)) return true
          if (frame(u, v) < 0) {
            if (solid(RISKY, u, v, out, WHITE, 0.4 + 0.3 * pulse, 0.06)) return (out.w = 0.55 + 0.45 * pulse), true
            if (solid(P_LIT, u, v, out, CYAN, 0.15, 0.06)) return true
            if (rows(u, v, out, cx - 0.22, -0.05, 0.44, 2, G.dash, WHITE)) return true
            return set(out, 0, 0), true
          }
        }
      }
      // Arrows between them.
      for (let j = 0; j < 2; j++) {
        const x = j ? 0.14 : -0.71
        if (rule(u, v, out, x, 0, x + 0.1, 0, 0.7, CYAN)) return true
        if (Math.abs(u - x - 0.12) < CW * 0.5 && Math.abs(v) < CH * 0.5) return set(out, 0.9, CYAN, G.caret), true
      }
      return false
    },
  )

  // 5 · Make alignment concrete: two bubbles meet in one shared card.
  let meet = 0
  let lx = 0
  let rx = 0
  const by = -0.38
  const CARD = box(-0.12, 0.42, 0.46, 0.26, 0.06)
  const L_BUBBLE: Sd = (u, v) => rbox(u - lx, v - by, 0.34, 0.18, 0.12)
  const R_BUBBLE: Sd = (u, v) => rbox(u - rx, v - by, 0.34, 0.18, 0.12)
  const agree = picture(
    5,
    (t) => {
      meet = smooth(0.1, 0.55, fract(t / 7)) * (1 - smooth(0.88, 1, fract(t / 7)))
      lx = -0.95 + 0.32 * meet
      rx = 0.7 - 0.32 * meet
    },
    (u, v, out) => {
      if (u < -1.45 || u > 1.15 || v < -0.85 || v > 0.9) return false
      const card = CARD
      // The card the two agree on: its edge warms as they meet.
      if (line(card, u, v, out, 0.4 + 0.6 * meet, WHITE)) return (out.w = meet), true
      if (card(u, v) < 0) {
        const k = meet
        if (rows(u, v, out, -0.5, 0.3, 0.76 * k, 3, G.equals, WHITE)) return true
        return set(out, 0, 0), true
      }
      for (let side = 0; side < 2; side++) {
        const cx = side ? rx : lx
        const g = side ? G.dash : G.tilde
        const tail = side ? -1 : 1
        if (Math.abs(u - cx) > 0.42 || Math.abs(v - by) > 0.3) continue
        const bubble = side ? R_BUBBLE : L_BUBBLE
        if (line(bubble, u, v, out, 0.95, CYAN)) return true
        if (bubble(u, v) < 0) {
          if (rows(u, v, out, cx - 0.22, by - 0.06, 0.44, 2, g, 0)) return true
          return set(out, 0, 0), true
        }
        if (rule(u, v, out, cx + 0.12 * tail, by + 0.18, cx + 0.2 * tail, by + 0.27, 0.9, CYAN)) return true
      }
      // Each bubble's line into the card, once they're close.
      if (meet > 0.3) {
        if (rule(u, v, out, lx + 0.1, by + 0.2, -0.37, 0.15, 0.6, 0, 12)) return true
        if (rule(u, v, out, rx - 0.1, by + 0.2, 0.13, 0.15, 0.6, 0, 12)) return true
      }
      return false
    },
  )

  // 6 · Systematise what works: one master tile stamps a grid of copies.
  let made = 0
  let fresh = -1
  const COPY = (i: number) => [-0.5 + (i % 4) * 0.35, -0.52 + Math.floor(i / 4) * 0.36] as const
  const STAMPS = Array.from({ length: 13 }, (_, i) => (i === 12 ? box(-1.0, -0.52, 0.14, 0.14, 0.04) : box(COPY(i)[0], COPY(i)[1], 0.14, 0.14, 0.04)))
  const stamp = (u: number, v: number, out: CellOut, cx: number, cy: number, a: number, sd: Sd) => {
    if (line(sd, u, v, out, 0.95, a)) return true
    if (sd(u, v) < 0) {
      if (len(u - cx + 0.05, v - cy + 0.05) < 0.03) return set(out, 1, WHITE, G.ring), true
      if (Math.abs(v - (cy + 0.05 - 0.025 * Math.sin((u - cx) * 30))) < CH * 0.5 && Math.abs(u - cx) < 0.1) return set(out, 1, a, G.tilde), true
      return set(out, 0, 0), true
    }
    return false
  }
  const system = picture(
    5.5,
    (t) => {
      const k = fract(t / 9)
      made = Math.floor(smooth(0.05, 0.8, k) * 12.999) * (1 - (k > 0.94 ? 1 : 0))
      fresh = made - 1
    },
    (u, v, out) => {
      if (u < -1.25 || u > 0.8 || v < -0.8 || v > 0.75) return false
      if (Math.abs(u + 1.0) < 0.2 && Math.abs(v + 0.52) < 0.2) {
        if (stamp(u, v, out, -1.0, -0.52, WHITE, STAMPS[12])) {
          out.w = 1
          return true
        }
      }
      for (let i = 0; i < made; i++) {
        const cx = -0.5 + (i % 4) * 0.35
        const cy = -0.52 + Math.floor(i / 4) * 0.36
        if (Math.abs(u - cx) < 0.17 && Math.abs(v - cy) < 0.17 && stamp(u, v, out, cx, cy, i === fresh ? WHITE : CYAN, STAMPS[i])) {
          if (i === fresh) out.w = Math.max(out.w ?? 0, 0.5)
          return true
        }
      }
      // A faint line from the master to the copy being made.
      if (fresh >= 0) {
        const [cx, cy] = COPY(fresh)
        if (rule(u, v, out, -0.84, -0.52, cx - 0.16, cy, 0.5, SHADOW, 10)) return true
      }
      return false
    },
  )

  return [fixed, flow, proof, risk, agree, system]
}
