// The hero's click melodies. Run with `npm run test:unit`.
import assert from "node:assert/strict"
import { test } from "node:test"

import { SCALE, TUNES, TUNE_LENGTH, chimeFreq } from "./hero-chime.ts"

test("every tune is ten notes, all in the rules' scale", () => {
  for (const tune of TUNES) {
    assert.equal(tune.length, TUNE_LENGTH)
    for (const f of tune) assert.ok(SCALE.includes(f), String(f))
  }
})

test("each click plays a different note from the one before", () => {
  for (let n = 1; n < TUNES.length * TUNE_LENGTH * 2; n++) {
    assert.notEqual(chimeFreq(n), chimeFreq(n - 1), `click ${n}`)
  }
})

test("after ten clicks the next tune starts", () => {
  assert.deepEqual(Array.from({ length: 10 }, (_, n) => chimeFreq(n)), TUNES[0])
  assert.deepEqual(Array.from({ length: 10 }, (_, n) => chimeFreq(10 + n)), TUNES[1])
})

test("after the last tune the first comes round again", () => {
  const all = TUNES.length * TUNE_LENGTH
  for (let n = 0; n < all; n++) assert.equal(chimeFreq(n + all), chimeFreq(n))
})

test("the tunes differ from one another", () => {
  assert.equal(new Set(TUNES.map((t) => t.join())).size, TUNES.length)
})
