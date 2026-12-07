# Ink wipe: the site's page transition

Part 1 of the visual upgrade. The order is: page transition, reactive type, home rhythm, craft pass, gallery board, intro.

## Why
The owner wants the portfolio to read as award-level to hiring managers, founders and design peers. Right now a route change is a 240ms fade, which nobody notices. One confident, recognisable transition across the whole site does more for that impression than many small effects. The owner chose the ink wipe over a title carry or a sheet slide.

## What it looks like
You click a nav link or an in-page link to another section (for example Home → Insights).
1. An ink panel rises from the bottom edge and covers the old page. A 2px ultramarine line leads it. This takes about 260ms.
2. The new page is revealed as the panel keeps travelling up and off the top. This takes about 320ms.

The whole wipe takes about 0.6s. The nav stays still above it, as it does today.

## Goals
- One signature move on every section-to-section route change, in light and dark themes.
- Opening a study keeps today's frame morph (`case-morph`) with its cross-fade. The two never play together.
- Reduced motion: an instant swap, as today.

## Non-goals
- Explicitly opting out of the wipe for in-page anchors, hash links or Suspense reveals. None of those start a route transition, and the existing `motion.spec` test that asserts this stays green.
- A loader or progress bar.

## Anti-goals
- Blur, gradients or glow on the panel. The panel is flat ink.
- Any delay before navigation starts. The wipe runs alongside navigation; it never waits for it.
- A white flash in dark mode.

## Constraints
- Built on the existing React `<ViewTransition default="page-swap">` in `app/layout.tsx`. No `next/dynamic` and no Suspense.
- Pure CSS view-transition pseudo-elements, animating only `clip-path` and `transform`, so it stays cheap in Safari.
- Where the browser has no view-transition support, the swap is instant.
- The panel is always `#101010`, the `.ink-band` paper colour, in both themes, so dark mode gets no light flash. The ultramarine edge keeps it visible against a dark page.

## Approaches
- **A. Ink wipe (chosen):** bold, recognisable, and fits the paper-and-ink look. Every click feels a little heavier.
- **B. Title carry:** refined, but it only works where the link text matches the next page's title.
- **C. Sheet slide:** quiet and on-brand, but too close to "nothing happened" to be a signature move.

## Decided
- The ink wipe on route changes; the study morph is kept as it is.
- The panel is `#101010` with a 2px ultramarine leading edge, and runs about 260ms + 320ms.
- The `motion.spec` "quarter of a second" budget becomes a 0.7s ceiling for page transitions. The test is renamed to say so.
- `DESIGN.md` §5 gets a short paragraph on the wipe and when it runs.

## Left to the builder
- How the ink shows through. My proposal: the `::view-transition` overlay's background is the ink. The old root and page snapshots clip away bottom-to-top, and the new ones are revealed bottom-to-top after a delay. The leading edge is drawn with an inset box-shadow or a border on the clipping snapshot.
- How study links opt out of the wipe. Either `addTransitionType("study")` with `:active-view-transition-type(study)`, or a class on `<html>` set from the link's `onNavigate`. Pick whichever Next 16 supports cleanly.
- Exact easing. Use the existing `--ease-out` and `--ease-settle` tokens.
- Verification:
  - e2e checks for the wipe rules (durations, and that it is off under reduced motion) and that the morph still pairs on study links.
  - A real-Safari check with `snapshots/safari-*` that no navigation frame goes over 100ms.
