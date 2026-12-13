# First-Visit Intro Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** On a first full load of `/`, the screen opens under ink with the owner's name, then the ink lifts off (the page-wipe gesture) as the hero lands. It plays once per browser.

**Architecture:**
- The head script decides whether the intro plays and sets `html.intro`.
- CSS animates an overlay that's server-rendered in `app/page.tsx`.
- A small client component handles the skip and the cleanup.

**Tech Stack:** Next.js 16, CSS animations, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-13-first-visit-intro-design.md`

## Global Constraints

- **Storage key:** `ap:intro`, value `"1"`.
- **The intro plays only when all of these hold:**
  - `location.pathname === "/"`
  - not `(prefers-reduced-motion: reduce)`
  - `localStorage` is readable and writable
  - the key is unset
- **Timings:**
  - The words rise in from about 150ms.
  - The lift starts at 1000ms and takes 420ms.
  - The hero's entrance is delayed by `--intro-delay: 1100ms` under `html.intro`.
  - A skip lifts at once over 300ms.
- **Look:** ink `#101010`, with a 2px `var(--accent)` line on its bottom edge. Its z-index is above the nav. It's `aria-hidden`.
- **Copy:** "Amritansh Pandey" / "Senior UX Designer". Nothing else.
- **Rules:** no `transition-all`, no `next/dynamic` or Suspense, transform and opacity only.

## Review Focus

- **A returning visitor never sees ink:** pinned by `a second visit plays nothing`.
- **A reload mid-intro doesn't replay it:** the key is set when the intro starts, pinned by the same test.
- **A client-side return home doesn't replay it:** pinned by `going home again later plays nothing`.
- **Other tests aren't slowed or blocked:** a global storageState marks the intro seen. Proven by the full suite showing no new failures.
- **No JS means no intro:** pinned by `without scripts there is no ink`.

### Task 1: The intro

**Files:**
- Create: `components/sections/hero/first-visit-intro.tsx`, `e2e/intro.spec.ts`, `e2e/seen-intro.json` (the storageState)
- Modify: `app/layout.tsx` (the head script), `app/page.tsx`, `app/globals.css`, `playwright.config.ts`

- [ ] **Tests** (`e2e/intro.spec.ts`, with a fresh storageState):
  - `a first visit opens under ink and lifts off`: the overlay is visible with both lines and covers the viewport. Within 2.5s it's gone and the h1 is in view.
  - `a second visit plays nothing`: reload, and `html` has no `intro` class and the overlay is hidden.
  - `a click lifts it at once`: click at 300ms, and the overlay is gone within 700ms.
  - `going home again later plays nothing`: after the intro, go to `/gallery` by the nav, then back home by the logo, and no overlay.
  - `landing elsewhere plays nothing`: `/gallery`, no class.
  - `with reduced motion there is no ink`.
  - `without scripts there is no ink` (`javaScriptEnabled: false`).
- [ ] Run them and see them fail. Implement. Run them and see them pass. Run the full suite, which should show no new failures.
- [ ] Add a DESIGN.md §5 line, then commit.
