// Unit tests for the hero statement's scroll-linked width. Run with `npm run test:unit`.
import assert from "node:assert/strict"
import { test } from "node:test"

import { gatherProgress, lineWidth } from "./hero-gather.ts"

test("progress runs from the hero at the top to 60% of it scrolled away", () => {
  assert.equal(gatherProgress(0, 1000), 0)
  assert.equal(gatherProgress(-300, 1000), 0.5)
  assert.equal(gatherProgress(-900, 1000), 1)
  assert.equal(gatherProgress(200, 1000), 0)
})

test("every line is wide at the start and narrow at the end", () => {
  for (const n of [0, 1, 2]) {
    assert.equal(lineWidth(0, n), 112)
    assert.equal(lineWidth(1, n), 76)
  }
})

test("the first line leads and the others follow a step behind", () => {
  assert.equal(lineWidth(0.1, 1), 112)
  assert.ok(lineWidth(0.1, 0) < 112)
  assert.ok(lineWidth(0.5, 0) < lineWidth(0.5, 2))
})
