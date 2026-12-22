// The proof strip only states what the case studies already say.
// Run with `npm run test:unit`.
import assert from "node:assert/strict"
import { test } from "node:test"

import { proofItems, proofPlaces } from "./data/proof.ts"
import { workItems } from "./data/work.ts"

const study = (slug) => workItems.find((w) => w.href === `/work/${slug}`)

test("every figure points at a case study that exists", () => {
  for (const p of proofItems) assert.ok(study(p.slug), p.slug)
})

test("every figure rests on its study's own words", () => {
  for (const p of proofItems) {
    const w = study(p.slug)
    assert.ok(`${w.metric} ${w.description}`.includes(p.source), `${p.slug}: "${p.source}"`)
  }
})

test("no two figures come from the same study, and Agent Pay gives none", () => {
  const slugs = proofItems.map((p) => p.slug)
  assert.equal(new Set(slugs).size, slugs.length)
  assert.ok(!slugs.includes("agent-commerce"))
})

test("every place named is one a study's byline names", () => {
  const bylines = workItems.map((w) => w.byline).join(" ")
  for (const place of proofPlaces) assert.ok(bylines.includes(place), place)
})
