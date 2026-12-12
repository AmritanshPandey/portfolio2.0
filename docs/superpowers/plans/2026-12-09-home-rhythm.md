# Home rhythm Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the home page a loud and quiet rhythm: Approach as the one ink band with an oversized heading, and Insights with a sticky side header.

**Architecture:**
- Pure CSS and markup changes on the existing `Section`, `ApproachSteps` and `SectionHeader`.
- The ink band reuses `.ink-band` tokens, plus dark glass tokens.
- Insights gets a `layout="aside"` option on `Section`.
- No new scripts.

**Tech Stack:** Next.js 16, React 19, Tailwind v4, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-09-home-rhythm-design.md`

## Global Constraints

- **No copy changes.** Every word stays the same.
- **No new JavaScript, listeners or animation.** No scroll fade-ins (DESIGN.md §5).
- **Focus-ring styling stays untouched.** No `transition-all`.
- **Ink band colours:**
  - paper `#101010` (light theme)
  - ink `#ECEAE4`
  - graphite `#9A978F`
  - accent `#8C93FF`
- **Approach heading:** `clamp(3.5rem, 13vw, 12rem)`, the display face, weight 800, the same width treatment as `.hero-statement`, on one line.
- **Insights aside:** on lg and up, the header takes columns 1–4, sticky at `top: calc(var(--nav-h) + 1.5rem)`, and the list takes columns 5–12. Below lg it's unchanged.

## Review Focus

- **Approach on a 320–375px phone:** the word must not overflow sideways. Test: no horizontal overflow at 375, with the heading on one line.
- **Dark theme:** the band must still differ from the page. `.dark .ink-band` paper is `#1A1A19`. Test: in dark, the band's background is not equal to the body's.
- **The ASCII field on ink:** its glyphs must be light. Test: the mean luminance of the canvas's non-transparent pixels is above 100.
- **Sticky header in a short window** (1280×720): the header must not cover the list rows. Test: the header's right edge is ≤ the list's left edge.
- **`#approach` and `#insights` hash links:** they must still land under the nav. `scroll-mt` is unchanged, and the existing `layout.spec` covers it.

---

### Task 1: Approach as the ink band with the oversized word

**Files:**
- Modify: `app/page.tsx` (Approach `Section`: `bg="approach"` becomes `bg="ink"`)
- Modify: `components/sections/thinking/approach-steps.tsx` (heading block: span 12 columns; heading class `approach-word`)
- Modify: `app/globals.css`:
  - `.ink-band` gets dark glass tokens. Copy the dark-theme values exactly: `--glass-edge` 0.09, `--glass-rim` 0.12, `--glass-shade` `rgb(0 0 0/.35)`, `--glass-line` `rgb(0 0 0/.4)`, `--glass-sheen` 0.07, `--glass-sheen-hot` 0.11, `--glass-rim-hot` 0.45.
  - A new `.approach-word` rule.
- Test: `e2e/home-rhythm.spec.ts` (new)

- [ ] **Step 1: Write the failing tests** (desktop 1440×900)
  - `approach is the ink band`: the background colour of `#approach` is `rgb(16, 16, 16)`.
  - `the approach heading is the page's one oversized word`: the `#approach h2` font size is ≥ 1.6× the `#insights h2` font size. Its height is less than 1.3× its font size (one line).
  - `the scene draws light glyphs on ink`: the `#approach canvas` mean RGB of pixels with alpha > 0 is above 100. Poll up to 5s.
  - `in dark the band still reads as a band`: with `.dark` on html, the `#approach` background differs from the `body` background.
  - On iPhone 13: `the word fits a phone`: `document.documentElement.scrollWidth <= innerWidth`, and the `#approach h2` height is less than 1.3× its font size.
- [ ] **Step 2:** Run `E2E_PORT=3200 npx playwright test e2e/home-rhythm.spec.ts`. Expected: FAIL (background is the paper colour, the word is small).
- [ ] **Step 3: Implement**
  - `bg="ink"` on Approach.
  - The heading block becomes `col-span-12`, and the `h2` gets `approach-word`. Keep `data-settle="title"`.
  - `.approach-word`:
    - `font-family: var(--font-display)`
    - weight 800
    - `font-size: clamp(3.5rem, 13vw, 12rem)`
    - `line-height: 0.86`
    - `letter-spacing: -0.045em`
    - `font-variation-settings: "wdth" 112`
    - `white-space: nowrap`
  - Below 768px, use `"wdth" 88` (as `.hero-statement`).
  - The glass tokens go into `.ink-band`.
- [ ] **Step 4:** Re-run the spec. Expected: PASS in Chromium and WebKit.
- [ ] **Step 5: Commit:** "Approach: the ink band, and its word set huge".

### Task 2: Insights with a sticky side header

**Files:**
- Modify: `components/shared/section.tsx`. Add the prop `layout?: "stack" | "aside"` (default `"stack"`). For `"aside"`, wrap the header and the children in `ledger-grid`:
  - The header goes in `col-span-12 lg:col-span-4 lg:sticky lg:top-[calc(var(--nav-h)+1.5rem)] lg:self-start`.
  - The children go in `col-span-12 lg:col-span-8 lg:col-start-5`.
  - The vertical gap below lg matches today's `mt-12 md:mt-20`.
- Modify: `components/shared/section-header.tsx`. Add the prop `aside?: boolean`. When it's true, the title and the description both span 12 inside the header column, so the description sits under the title rather than at columns 9–12.
- Modify: `components/sections/articles/insights-list.tsx`. Each row's `md:grid-cols-[4fr_7fr]` applies only below lg when it sits in the aside. Simplest: an `aside` prop on `InsightsList` that switches the rows to a single column (label above the title) at lg.
- Modify: `components/sections/articles/insights.tsx`. It passes `aside`.
- Modify: `app/page.tsx`: `layout="aside"` on Insights.
- Test: `e2e/home-rhythm.spec.ts`

- [ ] **Step 1: Write the failing tests**
  - Desktop 1440×900, `the insights title stays while the essays pass`: scroll `#insights` so that its top is 200px above the viewport top. The `#insights h2` bounding top stays within the range from `--nav-h` to `--nav-h + 80`.
  - Desktop, `the list starts off-centre, clear of the title`: the `.work-index` left edge is > 30% of the viewport width, and the header's right edge is ≤ the list's left edge.
  - At 1280×720, the same clearance check.
  - iPhone 13, `on a phone the header sits above the list`: the `#insights h2` bottom is < the `.work-index` top.
- [ ] **Step 2:** Run the spec. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement as listed in Files.
- [ ] **Step 4:** Re-run. Expected: PASS in both engines.
- [ ] **Step 5: Commit:** "Insights: the header holds at the side while the essays pass".

### Task 3: Document, verify, ship

**Files:** `DESIGN.md` §5 (one sentence: one ink band, one oversized word, one aside section).

- [ ] Run `npm run lint`, `npx tsc --noEmit`, `npm run test:unit` and `npm run check:ledger`. Expected: no new errors.
- [ ] Run the full `E2E_PORT=3200 npx playwright test`. Expected: no new failures against `snapshots/f-rules.txt`, compared with `snapshots/fdiff.py`.
- [ ] Take pictures of Approach and Insights before and after: light and dark, 1440 and 390.
- [ ] Run a headed GPU scroll check (`snapshots/scroll-start.mjs`-style rAF gaps) over Approach and Insights. Expected: no regular slow frames.
- [ ] Commit, get a fresh review, then open the PR.
