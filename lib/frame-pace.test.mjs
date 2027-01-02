import assert from "node:assert/strict"
import { test } from "node:test"
import { follow, slicesPerPass } from "./frame-pace.ts"

const FRAME = 1000 / 60
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`)

test("a 60Hz frame eases by exactly the given share", () => close(follow(0.2, FRAME), 0.2))

test("a late frame covers the ground of the frames it missed", () => {
  // Three frames at 0.2 leave 0.8³ of the distance.
  close(follow(0.2, FRAME * 3), 1 - 0.8 ** 3)
})

test("faster screens keep their full share, so the cursor is never slower there", () => {
  close(follow(0.2, 1000 / 120), 0.2)
})

test("a long stall lands near the target without passing it", () => {
  const k = follow(0.2, 5000)
  assert.ok(k > 0.7 && k < 1)
})

test("a picture is spread over the screen frames it lasts for", () => {
  assert.equal(slicesPerPass(20, FRAME), 3)
  assert.equal(slicesPerPass(30, FRAME), 2)
  assert.equal(slicesPerPass(20, 1000 / 120), 6)
  // A browser already at or below the field's rate draws it in one go.
  assert.equal(slicesPerPass(20, 50), 1)
  assert.equal(slicesPerPass(20, 200), 1)
})
