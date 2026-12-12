// Unit tests for the Approach band's cell edge. Run with `npm run test:unit`.
import assert from "node:assert/strict"
import { test } from "node:test"

import { columnHeight, edgeCells, edgeGlyph, edgeProgress } from "./ink-edge.ts"

test("nothing advances at progress 0", () => {
  assert.ok(edgeCells(80, 12, 0).every((v) => v === 0))
})

test("column heights only grow with progress", () => {
  for (let c = 0; c < 200; c++)
    for (let p = 0; p < 1; p += 0.05) assert.ok(columnHeight(c, p + 0.05) >= columnHeight(c, p) - 1e-9)
})

test("at progress 1 the skyline is ragged: the tallest near 0.82 but short of the top, none below 0.2", () => {
  const h = Array.from({ length: 200 }, (_, c) => columnHeight(c, 1))
  assert.ok(Math.max(...h) > 0.78)
  assert.ok(Math.max(...h) <= 0.82 + 1e-9)
  assert.ok(Math.min(...h) >= 0.2)
  assert.ok(new Set(h.map((v) => v.toFixed(2))).size > 20)
})

test("at progress 1 the bottom row has fully advanced", () => {
  const g = edgeCells(80, 12, 1)
  for (let c = 0; c < 80; c++) assert.equal(g[11 * 80 + c] & 1, 1)
})

test("letters sit within three rows of each column's frontier", () => {
  const cols = 90
  const rows = 14
  let letters = 0
  for (const p of [0.3, 0.6, 1]) {
    const g = edgeCells(cols, rows, p)
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (!(g[r * cols + c] & 2)) continue
        letters++
        const frontier = rows - Math.round(columnHeight(c, p) * rows)
        assert.ok(Math.abs(r - frontier) <= 3, `letter at ${c},${r} far from frontier ${frontier}`)
      }
  }
  assert.ok(letters > 30)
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

test("glyphs come from the text", () => {
  for (let i = 0; i < 50; i++) assert.ok("AB C".includes(edgeGlyph(i, i * 3, "AB C")))
})
