/**
 * The Approach band's cell edge: a skyline of letter-sized cells where one
 * colour advances on another as you scroll. Pure, so it can be tested and a
 * scroll position always draws the same frame (scrolling back reverses it).
 *
 * The advancing colour rises from the strip's bottom row. At the band's top
 * that is ink rising into paper; at its foot, paper rising into ink.
 */

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}
const hash2 = (a: number, b: number) => hash(a * 157.3 + b * 61.7)
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smoothstep = (k: number) => k * k * (3 - 2 * k)

// Smooth value noise across columns, so neighbours rise in ranges and peaks.
const SPAN = 7
const smooth = (c: number, salt: number) => {
  const i = Math.floor(c / SPAN)
  const f = smoothstep(c / SPAN - i)
  const a = hash(i * 13.1 + salt)
  const b = hash((i + 1) * 13.1 + salt)
  return a + (b - a) * f
}

// The tallest column stops short of the strip's top, so a little paper
// always separates the edge from whatever sits above the band.
const TOP = 0.82

/** Column `c`'s full height (0.2..TOP of the strip) and its start delay (0..0.45). */
const columnShape = (c: number) => {
  const v = clamp01((0.62 * smooth(c, 0) + 0.38 * hash(c * 3.7 + 1)) * 1.25 - 0.08)
  return { full: 0.2 + (TOP - 0.2) * v, delay: 0.45 * (0.6 * smooth(c, 9.3) + 0.4 * hash(c * 5.1 + 7)) }
}

/** The share (0..1) of the strip the advancing colour fills in column `c` at progress `p`. */
export function columnHeight(c: number, p: number): number {
  const { full, delay } = columnShape(c)
  return full * smoothstep(clamp01((p - delay) / (1 - delay)))
}

/**
 * The grid, `cols * rows`, row-major from the strip's top row.
 * Bit 0: the cell shows the advancing colour. Bit 1: it holds a letter.
 */
export function edgeCells(cols: number, rows: number, p: number): Uint8Array {
  const g = new Uint8Array(cols * rows)
  for (let c = 0; c < cols; c++) {
    const h = columnHeight(c, p)
    const frontier = rows - Math.round(h * rows)
    // A column that has barely started sheds no loose cells or letters yet.
    const life = clamp01(h * 6)
    for (let r = 0; r < rows; r++) {
      let v = r >= frontier ? 1 : 0
      const d = Math.abs(r - frontier)
      if (life > 0 && d <= 3) {
        // Loose cells: a few come away on either side of the frontier.
        // The bottom row stays whole, so the band always meets its strip.
        if (r < rows - 1 && hash2(c, r + 0.5) < life * (0.22 - 0.05 * d)) v ^= 1
        if (hash2(c + 0.31, r) < life * (0.36 - 0.1 * d)) v |= 2
      }
      g[r * cols + c] = v
    }
  }
  return g
}

/** Progress for an edge line at viewport y `edgeY`: 0 at the viewport's foot, 1 at `end * vh`. */
export function edgeProgress(edgeY: number, vh: number, end: number): number {
  return clamp01((vh - edgeY) / (vh - end * vh))
}

/** The letter for cell (c, r): the text walked along the row, so real words show in runs. */
export function edgeGlyph(c: number, r: number, text: string): string {
  return text[(((r * 53 + c) % text.length) + text.length) % text.length]
}
