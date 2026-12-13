# Gallery Board Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On desktop, the gallery's grid becomes a draggable board of 13 tiles (5 pictures plus 8 coded screens), and each tile opens the existing preview.

**Architecture:**
- A pure module (`lib/gallery-board.ts`) does the pan maths: clamping, momentum, and the click-or-drag test.
- A client component (`components/gallery/gallery-board.tsx`) renders the board's columns and handles the pointer, wheel and focus.
- The tile data lives in `components/gallery/board-tiles.tsx`.
- `ui-design-gallery.tsx` renders the board and the old grid side by side. CSS media queries pick which one shows.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind v4, Playwright, node --test.

**Spec:** `docs/superpowers/specs/2026-12-13-gallery-board-design.md`

## Global Constraints

- **The board shows only** under `(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)`. Otherwise the grid shows. These are CSS classes `.gallery-board-only` and `.gallery-grid-only` in globals.css.
- **The frame** is full bleed, `height: min(78svh, 820px)`. It opens centred.
- **Drag threshold** is 6px: past it, release doesn't open the tile.
- **Momentum** has friction 0.92 per 16ms frame and stops under 0.05px/frame. The reset glide takes 600ms, easing out.
- **Filters** dim non-matching tiles to `opacity: 0.2`. The count shows matching tiles.
- **Coded tiles** are Systems (3 skins, EmailAnatomy, BrandCards), Web App (DashboardMock, OutlookTable) and Mobile (SosSketch). Each one's preview links to its study ("Open the study", no arrow).
- No `next/dynamic` or Suspense, and no `transition-all`. Focus rings stay unchanged. Listeners go on the frame only, and the transform on the board only.

## Review Focus

- **Click versus drag:** a 5px wobble still opens the tile, and a 7px drag never does. Pinned in Task 2's tests.
- **Window resize while panned:** the pan re-clamps, so the board never shows empty space past its edge. Task 2: `resize re-clamps the board`.
- **Keyboard focus on an off-screen tile:** the board pans to it. Task 2: `tab brings a tile into view`.
- **Page scroll:** a vertical wheel over the board still scrolls the page. Task 2: `vertical wheel scrolls the page`.
- **The existing gallery spec** (ASCII header, featured card) stays green.

---

### Task 1: The pan maths

**Files:**
- Create `lib/gallery-board.ts`
- Test `lib/gallery-board.test.mjs`

**Produces:**
- `clampPan(x: number, y: number, frame: {w,h}, board: {w,h}): {x,y}`: x and y are the board's offset (≤ 0). If the board is smaller than the frame on an axis, it's centred on that axis.
- `centredPan(frame, board): {x,y}`
- `glide(v: number): number`: the next frame's velocity (v × 0.92, or 0 below 0.05).
- `isDrag(dx: number, dy: number): boolean`: the distance is more than 6px.

- [ ] Tests:
  - clampPan keeps the board's edges at or past the frame's edges, and is the identity inside range.
  - It centres a smaller board.
  - centredPan lands the middle of the board at the middle of the frame.
  - glide decays and reaches exactly 0.
  - isDrag(5,0) is false, isDrag(5,4) is true (6.4), isDrag(0,6) is false.
- [ ] Run `npm run test:unit` and see it fail. Implement. Run it again and see it pass.
- [ ] Commit "Gallery board: the pan maths".

### Task 2: The board on the page

**Files:**
- Create `components/gallery/board-tiles.tsx` and `components/gallery/gallery-board.tsx`
- Modify `components/gallery/ui-design-gallery.tsx` and `app/globals.css`
- Test `e2e/gallery-board.spec.ts`

**Interfaces:**
- `BoardTile = { id: string; title: string; category: "Web App"|"Systems"|"Mobile"; kind: "picture"|"coded"; image?: string; node?: ReactNode; href: string; width: number }`
- `BOARD_COLUMNS: BoardTile[][]`: 5 columns.
- `GalleryBoard({ columns, active, onOpen })`: `active` is the category or "All", and `onOpen(tile)` opens the preview.
- The frame is `[data-gallery-board]`, the board is `[data-board]`, and each tile is `button[data-tile="<id>"]`.
- `Shot` gains an optional `node` and `studyHref`. The preview renders `node` when set, and "Open the study" when `studyHref` is set.

- [ ] Write the failing e2e tests (desktop 1440×900 unless noted):
  - `the board replaces the grid on a desktop`: the board is visible, the grid hidden, 13 tiles.
  - `the board is bigger than its frame and opens centred`.
  - `dragging pans the board and stops at its edges`.
  - `a drag never opens a tile; a click does` (7px drag → no dialog; click → dialog with the tile's title).
  - `a coded tile's preview links to its study`.
  - `filters dim, never remove` (Mobile → only SosSketch at opacity 1, others at 0.2; count "1 shot").
  - `reset view glides back`.
  - `tab brings a tile into view`.
  - `vertical wheel scrolls the page`.
  - `resize re-clamps the board`.
  - `phones and reduced motion keep the grid` (iPhone 13; and desktop with reduced motion): the grid is visible and the board hidden.
  - `no sideways overflow` at 1440 and 1024.
- [ ] Run them and see them fail. Implement. Run them, plus `e2e/gallery.spec.ts`, and see them pass.
- [ ] Commit "Gallery: the interface board".

### Task 3: Verify and ship

- [ ] Lint, tsc, unit tests, `check:ledger`, the full e2e suite (fdiff: NEW none), pictures, and a headed drag-smoothness check. Add a DESIGN.md §4 line on the board.
- [ ] Commit, run a fresh review, then open the PR.
