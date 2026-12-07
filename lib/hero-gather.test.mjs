// Unit tests for the hero statement's scroll-linked width. Run with `npm run test:unit`.
import assert from "node:assert/strict"
import { test } from "node:test"

import { gatherProgress, lineWidth } from "./hero-gather.ts"

test("progress runs from the top of the page to the statement gone under the nav", () => {
  assert.equal(gatherProgress(0, 400), 0)
  assert.equal(gatherProgress(200, 400), 0.5)
  assert.equal(gatherProgress(600, 400), 1)
  assert.equal(gatherProgress(-50, 400), 0)
  assert.equal(gatherProgress(100, 0), 1)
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
