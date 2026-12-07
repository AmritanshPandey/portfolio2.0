# Reactive Type Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The hero statement's three lines narrow on Archivo's width axis as the hero scrolls away, and widen again on the way back.

**Architecture:** A pure function in `lib/hero-gather.ts` maps scroll progress to each line's width. A small client island, `HeroGather`, renders nothing. It watches the hero with an IntersectionObserver, listens to scroll only while the hero is on screen, and writes `font-variation-settings` to the three line spans once per frame. The hero stays a server component.

**Tech Stack:** Next.js 16, React 19, TypeScript, `node --test` units, and Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-07-reactive-type-design.md`

## Global Constraints
- Width 112 → 76. Line n (0, 1, 2) starts at progress n × 0.1, and every line reaches 76 at progress 1.
- Progress is 0 when the hero's top is at the top of the screen and 1 when it has scrolled 60% of the hero's height out of view. It is clamped to 0–1.
- Active only at ≥768px, and only when `useAmbientMode("desktop") === "live"`. Otherwise the island writes nothing and removes any inline width it set.
- Scroll is listened to only while the hero intersects the screen. The hero's height is cached and re-measured on resize. One write per animation frame, to the line spans only.
- No `next/dynamic` or Suspense. The server-rendered CSS (112 desktop, 88 phone) is unchanged.
- Do not touch focus rings.

## Review Focus
- **Reload partway down the page.** The width must match the current position at once, not jump from 112 on the first scroll. Covered by Task 2 "loads scrolled".
- **Resizing from desktop to below 768px.** Inline widths must be removed so the phone's 88 shows. Covered by Task 2 "narrow window".
- **Heading height.** It must not change as the width changes, or the page jumps. Covered by Task 2.
- **Reduced motion.** It stays at 112. Covered by Task 2.
- **Leaving and re-entering the hero quickly.** The last frame written must match the final position. Covered by Task 2 "back to top".

---

### Task 1: The mapping

**Files:**
- Create: `lib/hero-gather.ts` and `lib/hero-gather.test.mjs`.

**Interfaces:**
- Produces:
  - `export const GATHER = { from: 112, to: 76, reach: 0.6, stagger: 0.1 } as const`
  - `export function gatherProgress(heroTop: number, heroHeight: number): number`. Here `heroTop` is `getBoundingClientRect().top`. It returns `clamp(-heroTop / (heroHeight * GATHER.reach), 0, 1)`.
  - `export function lineWidth(progress: number, line: number): number`. Line `n` maps progress from `[n * stagger, 1]` onto `[0, 1]` (clamped), eases it with `1 - (1 - t) ** 2`, and returns `from + (to - from) * eased`, rounded to one decimal place.

- [ ] **Step 1: Write the tests:**
  - `gatherProgress(0, 1000) === 0`, `gatherProgress(-300, 1000) === 0.5`, `gatherProgress(-900, 1000) === 1` and `gatherProgress(200, 1000) === 0`.
  - `lineWidth(0, n) === 112` for n = 0, 1 and 2; `lineWidth(1, n) === 76` for n = 0, 1 and 2.
  - `lineWidth(0.1, 1) === 112` (the second line hasn't started yet) and `lineWidth(0.1, 0) < 112`.
  - `lineWidth(0.5, 0) < lineWidth(0.5, 2)` (the first line leads).
- [ ] **Step 2: Run** `npm run test:unit`. Expected: FAIL, because the module isn't found.
- [ ] **Step 3: Implement** both functions.
- [ ] **Step 4: Run** `npm run test:unit`. Expected: PASS (37 + the new tests).
- [ ] **Step 5: Commit** with the message "Hero gather: width mapping".

### Task 2: The island

**Files:**
- Create: `components/sections/hero/hero-gather.tsx` (`"use client"`).
- Modify: `components/sections/hero/hero.tsx`, to render `<HeroGather />` inside `#hero`.
- Test: `e2e/hero-gather.spec.ts` (new).

**Interfaces:**
- Consumes: `GATHER`, `gatherProgress` and `lineWidth` from Task 1. Also `useAmbientMode` from `hooks/use-ambient-still.ts`.
- Produces: `export function HeroGather(): null`. It queries `#hero .hero-statement > [data-hero-line]` and writes `style.fontVariationSettings = '"wdth" ' + w` to each line.

- [ ] **Step 1: Write `e2e/hero-gather.spec.ts`**, using a 1440×900 viewport and a full battery stub (`addInitScript` defining `navigator.getBattery` as charging at level 1). It reads the `wdth` value from each line's computed `font-variation-settings`.
  - **At the top:** all three lines read 112.
  - **Partway:** after scrolling to 25% of the hero's height and waiting 300ms, line 0 is below 112 and above 76, and line 0 is at or below line 2.
  - **Past the end:** after scrolling to 80% of the hero's height, all three lines are at or below 76.5.
  - **Heading height:** the height of `.hero-statement` at the top equals its height past the end, within 0.5px.
  - **Back to top:** scroll to 80%, then back to 0, then wait 300ms. All three lines read 112.
  - **Loads scrolled:** go to `/`, scroll to 50%, reload. After 800ms, line 0 is below 112 with no further scrolling.
  - **Reduced motion:** with `reducedMotion: "reduce"` and scrolled to 50%, all three lines read 112.
  - **Narrow window:** at 390×844 and scrolled to 50%, all three lines read 88. Separately, at 1440 scroll to 50%, then resize to 700 wide. The lines read 88.
- [ ] **Step 2: Run** `E2E_PORT=3200 npx playwright test e2e/hero-gather.spec.ts`. Expected: FAIL, because the lines stay at 112 when scrolled.
- [ ] **Step 3: Implement `HeroGather`.** Use `matchMedia("(min-width: 768px)")` for the size gate and `useAmbientMode("desktop")` for stillness. An IntersectionObserver on `#hero` adds and removes a passive scroll listener. Writes go through `requestAnimationFrame` and happen only when a line's value changes. The island writes once when it attaches (this covers loading partway down). When it is inactive, it removes the inline styles.
- [ ] **Step 4: Run** the spec in both browsers, then `npx tsc --noEmit` and `npm run lint`. Expected: all pass.
- [ ] **Step 5: Commit** with the message "Hero statement gathers as you scroll".

### Task 3: Rule, measure, ship
- [ ] **Step 1:** Add a sentence to DESIGN.md §5: the hero statement's width follows the scroll (112 → 76 over 60% of the hero), on tablet and desktop only, still under reduced motion.
- [ ] **Step 2:** Run `snapshots/safari-measure.mjs` against `/` in real Safari; if it won't start a session, use a WebKit and Chromium scroll-frame script. Expected: hero-section frames no worse than on main, with no frame over 100ms caused by the change. Compare with the change disabled by reduced motion, in the same build.
- [ ] **Step 3:** Run lint, `tsc`, unit tests, `check:ledger`, the build, and the full e2e suite. Compare the failures with `snapshots/f-rules.txt`. Expected: no new failures.
- [ ] **Step 4:** Commit, push `feat/reactive-type`, and open the PR with frames at 0%, 30% and 60%. Do not merge without the owner's word.
