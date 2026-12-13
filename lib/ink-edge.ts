/**
 * The Approach band's edge: an ordered dither, where one colour advances on
 * another in square cells as you scroll, like a halftone screen. Pure, so a
 * scroll position always draws the same frame (scrolling back reverses it).
 *
 * The advancing colour rises from the strip's foot. At the band's top that is
 * ink rising into paper; at its foot, paper rising into ink. Finished, the
 * strip fades from solid at its foot to almost nothing at its far side.
 */

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

// The standard 8×8 Bayer matrix: thresholds 0..63, spread so any density
// fills cells evenly.
const BAYER8 = [
  0, 32, 8, 40, 2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37,
  63, 31, 55, 23, 61, 29, 53, 21,
]

/**
 * The share of cells filled at `depth` (0 at the strip's foot, 1 at its far
 * side) for progress `p`: the gradient slides up the strip as `p` grows.
 */
export function edgeDensity(depth: number, p: number): number {
  return clamp01(p - depth)
}

/** The grid, `cols * rows`, row-major from the strip's top row. 1: the advancing colour. */
export function edgeCells(cols: number, rows: number, p: number): Uint8Array {
  const g = new Uint8Array(cols * rows)
  for (let r = 0; r < rows; r++) {
    const density = edgeDensity((rows - 1 - r) / rows, p)
    if (density <= 0) continue
    // Anchored to the foot row, so the pattern doesn't shift as rows change.
    const row = ((rows - 1 - r) % 8) * 8
    for (let c = 0; c < cols; c++) if (BAYER8[row + (c % 8)] / 64 < density) g[r * cols + c] = 1
  }
  return g
}

/** Progress for an edge line at viewport y `edgeY`: 0 at the viewport's foot, 1 at `end * vh`. */
export function edgeProgress(edgeY: number, vh: number, end: number): number {
  return clamp01((vh - edgeY) / (vh - end * vh))
}
