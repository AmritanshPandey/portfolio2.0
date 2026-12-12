# Approach Edge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The home page's Approach ink band opens and closes on a scroll-driven skyline of letter cells.

**Architecture:** A pure module (`lib/ink-edge.ts`) turns a column count, row count and progress into a cell grid; a client component draws one canvas strip at the band's top and one at its foot from that grid, reading progress from scroll only while a strip is near the screen. `Section` gains an `edges` slot that renders the strips and grows the band's padding by `--ink-edge`.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind v4, canvas 2D, Playwright, node --test.

**Spec:** `docs/superpowers/specs/2026-12-12-approach-edge-design.md`

## Global Constraints

- Strip height `--ink-edge: clamp(96px, 12vw, 208px)`; cells square, 14px from 768px up, 12px below.
- Top edge: progress 0 when the band's top is at the viewport's foot, 1 when it is a third of the way down (`0.33 * vh`). Bottom edge: 0 when the band's foot is at the viewport's foot, 1 at `0.4 * vh`.
- Still frame (reduced motion or low battery, `useAmbientMode("anywhere") === "still"`): top at 1, bottom at 0.5.
- Letters: the six Approach step titles, uppercase, Martian Mono (`--ff-mono`). No new copy.
- Colours: paper = the page's background (`document.body`), ink = the band's background (the section's computed `background-color`). Dark theme works through the same reads.
- Scroll listener only while a strip is within 400px of the screen (IntersectionObserver); the strip's rect read once per frame after scroll (content above changes height after load, so a cached offset would go stale; measured: no forced layout); redraw only when progress changes. No `transition-all`, no `next/dynamic`/Suspense, `aria-hidden`.

## Review Focus

- **Theme switch while on screen:** colours must follow (re-read colours on `html` class change). Covered in Task 2 (`dark theme draws the band's dark ink`).
- **Resize across 768px:** cell size and column count update without a stale grid. Task 2 redraws on ResizeObserver; covered by `phone strip uses 12px cells`.
- **Hash link `/#approach`:** lands with the strip visible and the heading below the nav. Task 2 test `hash link lands under the nav`.
- **Fast scroll / jump:** progress is a pure function of position, so a jump (`scrollTo`) draws the right frame. Task 2 test `scrolling back reverses exactly`.
- **Existing home-rhythm tests** (band colour, word size, glyph brightness): must stay green, since the band's background and contents are unchanged.

---

### Task 1: The skyline maths

**Files:**
- Create: `lib/ink-edge.ts`
- Test: `lib/ink-edge.test.mjs`

**Interfaces:**
- Produces:
  - `columnHeight(c: number, p: number): number`: the fraction (0..1) of the strip that the advancing colour fills in column `c` at progress `p`.
  - `edgeCells(cols: number, rows: number, p: number): Uint8Array`: `cols*rows`, row-major from the strip's top row. Bit 0 = advancing colour, bit 1 = holds a letter.
  - `edgeProgress(edgeY: number, vh: number, end: number): number`: progress for an edge line at viewport y `edgeY`, 0 at `vh` and 1 at `end*vh`, clamped.
  - `edgeGlyph(c: number, r: number, text: string): string`

The advancing colour rises from the strip's bottom row. The top strip uses ink advancing on paper; the bottom strip uses paper advancing on ink. That is one function, and the caller picks the colours.

- [ ] **Step 1: Write the failing tests**

```js
test("nothing advances at progress 0", () => { assert.ok(edgeCells(80, 12, 0).every((v) => v === 0)) })
test("column heights only grow with progress", () => {
  for (let c = 0; c < 200; c++) for (let p = 0; p < 1; p += 0.05) assert.ok(columnHeight(c, p + 0.05) >= columnHeight(c, p) - 1e-9)
})
test("at progress 1 the skyline is ragged: some column full, none below 0.2", () => {
  const h = Array.from({ length: 200 }, (_, c) => columnHeight(c, 1))
  assert.ok(Math.max(...h) > 0.95); assert.ok(Math.min(...h) >= 0.2)
})
test("at progress 1 the bottom row has fully advanced", () => {
  const g = edgeCells(80, 12, 1); for (let c = 0; c < 80; c++) assert.equal(g[11 * 80 + c] & 1, 1)
})
test("letters sit within three rows of each column's frontier", () => { /* for p in .3,.6,1: every bit-1 cell has |r - frontierRow(c)| <= 3 where frontierRow = rows - round(columnHeight(c,p)*rows) */ })
test("the grid is deterministic", () => { assert.deepEqual(edgeCells(60, 10, 0.7), edgeCells(60, 10, 0.7)) })
test("progress runs 0 to 1 and clamps", () => {
  assert.equal(edgeProgress(900, 900, 0.33), 0); assert.equal(edgeProgress(297, 900, 0.33), 1)
  assert.equal(edgeProgress(2000, 900, 0.33), 0); assert.equal(edgeProgress(-50, 900, 0.33), 1)
})
test("glyphs come from the text", () => { for (let i = 0; i < 50; i++) assert.ok("AB C".includes(edgeGlyph(i, i * 3, "AB C"))) })
```

- [ ] **Step 2: Run** `npm run test:unit`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `lib/ink-edge.ts`. Column height is a smooth value-noise height in [0.2, 1], with the column's own delay in [0, 0.45], so `h = height * smoothstep(clamp((p - delay) / (1 - delay)))`. Loose cells: within 3 rows of the frontier, a hashed probability falling with distance flips bit 0. Letters: a hashed probability of about 0.35 at distance 0, falling to 0.05 at 3. Letters walk the text along a row (`text[(r * 53 + c) % len]`), so runs of real words show.
- [ ] **Step 4: Run** `npm run test:unit`. Expected: all pass.
- [ ] **Step 5: Commit** "Ink edge: the skyline as a pure function".

### Task 2: The strips on the band

**Files:**
- Create: `components/sections/thinking/approach-edge.tsx`
- Modify: `components/shared/section.tsx` (`edges?: React.ReactNode`), `app/page.tsx`, `app/globals.css` (`--ink-edge` on `:root`), `components/sections/thinking/approach-steps.tsx` (export `STEP_TITLES`)
- Test: `e2e/approach-edge.spec.ts`

**Interfaces:**
- Consumes: Task 1's four functions.
- Produces:
  - `ApproachEdges()`: two `div[data-ink-edge="top"|"bottom"]` strips, `aria-hidden`, absolutely placed at the section's top and foot, height `var(--ink-edge)`, each with a canvas. Each strip mirrors its current progress in `data-progress` (2 decimals) for tests.
  - With `edges`, `Section` adds `var(--ink-edge)` to both paddings and renders the slot before `.ledger`.

- [ ] **Step 1: Write the failing e2e tests** (Chromium and WebKit; helper `inkShare(page, side)` reads the strip's canvas and returns the share of opaque pixels within 30 of the band's ink colour):
  - `the band opens and closes on strips` (two strips, each `--ink-edge` tall, ±1px, at 1440: 172.8px).
  - `before the band arrives the top edge is low`: with the band's top at the viewport's foot, `data-progress` < 0.1, `inkShare(top)` < 0.1.
  - `once it's a third of the way up the edge has risen`: `data-progress` == 1, `inkShare(top)` between 0.35 and 0.9.
  - `the bottom edge recedes as you leave`: the bottom strip's ink share falls from > 0.9 (foot at the viewport's foot) to < 0.75 (foot at 0.4·vh).
  - `scrolling back reverses exactly`: progress and ink share at a position equal their values after scrolling away and back.
  - `reduced motion holds a finished frame`: emulate reduced motion, load with the band off screen, then top `data-progress` == 1 and bottom == 0.5.
  - `dark theme draws the band's dark ink` (theme stored as next-themes does): the top strip has pixels near rgb(26,26,25) and the strip's paper is near rgb(16,16,16).
  - `phone strip uses 12px cells, nothing runs off the screen` (iPhone 13): `scrollWidth == innerWidth`, the strip's `data-cell` == "12".
  - `hash link lands under the nav`: `/#approach`, the band's rule is below the nav.
- [ ] **Step 2: Run** `E2E_PORT=3200 npx playwright test e2e/approach-edge.spec.ts`. Expected: FAIL (no strips).
- [ ] **Step 3: Implement** the component, the Section slot, the page wiring and the CSS var, per the Global Constraints. Draw paper and ink cells with `fillRect` at whole device pixels, and letters with `fillText` centred in the cell at about 0.72× the cell size in the opposite colour. Re-read colours on a MutationObserver of `html`'s `class`.
- [ ] **Step 4: Run** the new spec and `e2e/home-rhythm.spec.ts`. Expected: all pass.
- [ ] **Step 5: Commit** "Approach: the ink comes in and goes out in cells".

### Task 3: Document, verify, ship

**Files:** Modify `DESIGN.md` §4 (the rhythm bullet: "its ink band opens and closes on a cell edge (`ApproachEdges`), the only one").

- [ ] Lint, `npx tsc --noEmit`, `npm run test:unit`, `npm run check:ledger`. Expected: clean, apart from pre-existing notes.
- [ ] Full e2e. Expected: no new failures against the baseline (`python3 snapshots/fdiff.py`).
- [ ] Pictures at 1440 (light and dark) and 390, at the top edge's start, middle and end, and at the bottom edge.
- [ ] Headed GPU scroll check over both edges. Expected: no frames over 20ms apart from the first.
- [ ] Commit "Design rules: the band's cell edge".
