# Craft pass

## Why

Item 4 of the visual-upgrade series. Judges and hiring managers poke at the details: every link should answer a hover, phones should be as finished as desktop, and nothing should be cut off. An audit (desktop 1440 and iPhone 13, 18 pages) found the gaps below. No copy, layout or motion changes beyond them.

## Changes

- **Hover on the dead links.**
  - Each case study's ending bar: "All work" and the email address (`components/study/study-next.tsx`) get the site's link hover: accent colour plus underline, `transition-colors`.
  - The essays index rows (`components/articles/articles-index.tsx`) already dim their neighbours on hover, but the hovered title itself doesn't change. Its title now turns accent, as the home page's Insights rows do.
- **The email builder study on phones.** The "Before / After" comparison (`BuilderShift` in `components/study/email-visuals.tsx`) ran 90px past a 390px screen, because a grid item's min-content width came from the unwrapped code. Both figures get `min-w-0`, so the code scrolls sideways inside its own dark box and the captions wrap.
- **Tap targets of at least 24×24px on phones:**
  - The essay and gallery filter chips (22px tall) get `min-h-6` on coarse pointers only, so desktop is unchanged.
  - The ending bar's links get a 24px minimum height.
  - The About photo dots (a 16px hit area at a 14px pitch) get a 24px hit area at a 24px pitch on coarse pointers only (`pointer-coarse:`), so the desktop look is unchanged.

## Not changed

- The Approach glass pane keeps its 20px corner. globals.css documents it as "the one soft object on the sheet", a deliberate exception to the 2–4px rule.
- Every other non-mockup corner already renders at 4px or less.
- The footer links are exactly 24px tall, which passes.

## Approaches considered

There's one sensible way, which is to fix each element where it's defined. A global rule (a minimum height on every `button`) would shift layouts across the site.

## Tests

`e2e/craft.spec.ts`, Chromium and WebKit:
- Hovering each named link changes its colour.
- No element on the email builder study runs past a 390px screen.
- Each named control is at least 24×24px on a phone.
- The photo dots keep their desktop pitch on a fine pointer.
