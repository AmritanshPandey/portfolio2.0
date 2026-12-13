// Unit tests for the Approach band's dithered edge. Run with `npm run test:unit`.
import assert from "node:assert/strict"
import { test } from "node:test"

import { edgeCells, edgeDensity, edgeProgress } from "./ink-edge.ts"

const filled = (g) => g.reduce((n, v) => n + v, 0)
const rowShare = (g, cols, r) => filled(g.subarray(r * cols, (r + 1) * cols)) / cols

test("nothing advances at progress 0", () => {
  assert.ok(edgeCells(80, 12, 0).every((v) => v === 0))
})

test("the fill only grows with progress", () => {
  let last = -1
  for (let p = 0; p <= 1.0001; p += 0.05) {
    const n = filled(edgeCells(96, 14, Math.min(p, 1)))
    assert.ok(n >= last, `fill dropped at ${p}`)
    last = n
  }
})

test("each cell, once filled, stays filled as progress rises", () => {
  const a = edgeCells(64, 12, 0.4)
  const b = edgeCells(64, 12, 0.7)
  for (let i = 0; i < a.length; i++) if (a[i]) assert.equal(b[i], 1)
})

test("finished, it fades from a whole foot row to a near-empty far row", () => {
  const cols = 96
  const rows = 14
  const g = edgeCells(cols, rows, 1)
  assert.equal(rowShare(g, cols, rows - 1), 1)
  assert.ok(rowShare(g, cols, 0) < 0.15)
  // A halftone grain varies row to row, so compare thirds of the strip.
  const third = (k) => {
    let n = 0
    for (let r = Math.round((k * rows) / 3); r < Math.round(((k + 1) * rows) / 3); r++) n += rowShare(g, cols, r)
    return n
  }
  assert.ok(third(0) < third(1) && third(1) < third(2))
  const all = filled(g) / g.length
  assert.ok(all > 0.4 && all < 0.6, `overall ${all}`)
})

test("halfway, the foot is denser than the far side", () => {
  const cols = 96
  const rows = 14
  const g = edgeCells(cols, rows, 0.5)
  assert.ok(rowShare(g, cols, rows - 1) > 0.4)
  assert.equal(rowShare(g, cols, 0), 0)
})

test("density is the progress less the depth, clamped", () => {
  assert.equal(edgeDensity(0, 1), 1)
  assert.equal(edgeDensity(1, 1), 0)
  assert.equal(edgeDensity(0.3, 0.2), 0)
  assert.ok(Math.abs(edgeDensity(0.25, 0.75) - 0.5) < 1e-9)
})

test("the grid is deterministic", () => {
  assert.deepEqual(edgeCells(60, 10, 0.7), edgeCells(60, 10, 0.7))
})

test("progress runs 0 to 1 and clamps", () => {
  assert.equal(edgeProgress(900, 900, 0.33), 0)
  assert.equal(edgeProgress(297, 900, 0.33), 1)
  assert.equal(edgeProgress(2000, 900, 0.33), 0)
  assert.equal(edgeProgress(-50, 900, 0.33), 1)
  assert.ok(Math.abs(edgeProgress(598.5, 900, 0.33) - 0.5) < 1e-9)
})
