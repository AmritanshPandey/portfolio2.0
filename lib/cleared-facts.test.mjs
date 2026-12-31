// Agent Pay: only the facts cleared in docs/redesign/DECISIONS.md (D3) may be
// public. Who used the demo, where, how fast it was built, and partner names
// stay private. This scans everything the site renders from.
// Run with `npm run test:unit`.
import assert from "node:assert/strict"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const ROOTS = ["app", "components", "lib", "data", "hooks"]
const SOURCE = /\.(tsx?|json|mdx?)$/

function* files(dir) {
  let entries = []
  try { entries = readdirSync(dir) } catch { return }
  for (const name of entries) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) yield* files(path)
    else if (SOURCE.test(name) && !name.includes(".test.")) yield path
  }
}

// Anywhere on the site.
const PRIVATE = [/\bCPO\b/, /Money ?20\/20/i, /Haptic Labs/i, /ElevenLabs/i, /ChatGPT/i, /\bGemini\b/, /Innovate at McLaren/i]
// On the Agent Pay page and its preview: how long the demo took, and what it runs on.
const AGENT_PAY = [/two[- ]weeks?/i, /\b2 weeks\b/i, /\bClaude\b/]

test("no private Agent Pay fact appears anywhere the site renders from", () => {
  const hits = []
  for (const root of ROOTS) {
    for (const path of files(root)) {
      const text = readFileSync(path, "utf8")
      for (const re of PRIVATE) if (re.test(text)) hits.push(`${path}: ${re}`)
    }
  }
  assert.deepEqual(hits, [])
})

test("the Agent Pay page says nothing about how fast the demo was built or what it runs on", () => {
  const hits = []
  for (const path of files("app/work/agent-commerce")) {
    const text = readFileSync(path, "utf8")
    for (const re of AGENT_PAY) if (re.test(text)) hits.push(`${path}: ${re}`)
  }
  assert.deepEqual(hits, [])
})

test("the Agent Pay outcome is the cleared wording", () => {
  const page = readFileSync("app/work/agent-commerce/page.tsx", "utf8")
  assert.ok(page.includes("The silent guardian became Mastercard's direction for agentic commerce."))
})
