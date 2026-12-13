// Unit tests for the gallery board's pan maths. Run with `npm run test:unit`.
import assert from "node:assert/strict"
import { test } from "node:test"

import { centredPan, clampPan, glide, isDrag } from "./gallery-board.ts"

const frame = { w: 1000, h: 600 }
const board = { w: 2400, h: 1400 }

test("clampPan keeps the board covering the frame", () => {
  assert.deepEqual(clampPan(50, 80, frame, board), { x: 0, y: 0 })
  assert.deepEqual(clampPan(-5000, -5000, frame, board), { x: -1400, y: -800 })
  assert.deepEqual(clampPan(-300, -200, frame, board), { x: -300, y: -200 })
})

test("clampPan centres a board smaller than the frame", () => {
  assert.deepEqual(clampPan(-999, 999, { w: 1000, h: 600 }, { w: 800, h: 1400 }), { x: 100, y: 0 })
})

test("centredPan puts the board's middle at the frame's middle", () => {
  assert.deepEqual(centredPan(frame, board), { x: -700, y: -400 })
})

test("glide decays and comes to rest at exactly 0", () => {
  let v = 30
  let n = 0
  while (v !== 0 && n < 500) {
    const next = glide(v)
    assert.ok(Math.abs(next) < Math.abs(v))
    v = next
    n++
  }
  assert.equal(v, 0)
  assert.ok(n < 200)
  assert.equal(glide(-0.04), 0)
})

test("isDrag is past 6px of travel", () => {
  assert.equal(isDrag(5, 0), false)
  assert.equal(isDrag(0, 6), false)
  assert.equal(isDrag(5, 4), true)
})
