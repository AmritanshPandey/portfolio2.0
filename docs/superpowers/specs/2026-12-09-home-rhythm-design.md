# Home rhythm: one ink band, one huge word, one broken grid

## Why

After the hero and the work deck, every home section is the same paper sheet, built the same way: a rule, a title on the left, an intro on the right, then the content. The page reads flat from the deck to the footer. Award-level pages alternate loud and quiet. The owner excluded new images, so the loud moments come from colour, scale and layout, using words already on the page.

Target rhythm: hero (loud), work deck (dense), Explorations (quiet), **Approach (loud, ink)**, **Insights (off-grid)**, Advisory and About (quiet), footer (ink, as today).

## 1. Approach becomes the ink band

- `app/page.tsx`: the Approach section goes from `bg="approach"` to `bg="ink"`. `Section` already turns that into `.ink-band`: near-black paper `#101010`, ink `#ECEAE4`, graphite, and light ultramarine `#8C93FF`. The band pads its foot too.
- **The ASCII scene goes onto ink unchanged.** `AsciiField` reads `--text-muted` and `--accent` from the canvas's own computed style, so inside the band its glyphs come out graphite, and the hot ones light ultramarine. The motif, the motion and the frame rate stay as they are. The field's top and foot already fade through a mask, so it rises out of the band, not out of paper.
- **The steps' glass pane on ink.** Inside `.ink-band`, the glass tokens (`--glass-line`, `--glass-edge`, `--glass-shade`, `--glass-sheen`) take their dark-theme values, so the pane reads as dark glass, not a light sheet. `.approach-glass` keeps its formula: 56% of `--background` and a 3px blur, which now means 56% of `#101010`.
- **Dark theme.** `.dark .ink-band` already lifts the paper to `#1A1A19`, so the band still reads as a band against the dark page.

## 2. One oversized word: the Approach heading

- The heading "Approach" is set in the display face at hero scale, the same family, weight and width treatment as `.hero-statement`.
  - **Size:** `clamp(3.5rem, 13vw, 12rem)`. That's about 190px at 1440px wide.
  - **Width:** it spans the full grid width on desktop, instead of a section title in six columns.
- The intro line, "How I turn ambiguity into decisions teams can build from.", stays as it is and sits under the word.
- **The scene's quiet patch** is measured from the heading block, so the ground keeps quiet around the larger word with no other change. The illustration and the steps keep their slots in the row below.
- **Phones:** the word scales down with the clamp and stays on one line. The test covers 375px.

## 3. One broken grid: Insights

- **Desktop (lg and up):** the section header and the list sit side by side instead of stacked.
  - **The header column (columns 1–4)** holds the title "Insights" and its description. It's `position: sticky` under the nav, so it stays put while the essays scroll past.
  - **The list (columns 5–12)** starts off-centre, at the fifth column.
  - Inside each row, the category label sits above the title rather than beside it, because the list is narrower now.
- **Below lg:** it's exactly as today, with the header stacked above the list.
- **No scripts.** Sticky is plain CSS, so nothing new listens to scroll. The scroll hold, the hover-to-open summaries and the settle all stay as they are.
- `Section` gets a `layout="aside"` option that renders the header as a sticky side column. Insights is its only user.

## Unchanged

- Explorations, Advisory, About and the footer stay as they are.
- No copy changes: every word on the page stays the same.
- **No new motion:** no scroll fade-ins and no new listeners (DESIGN.md §5). The heading keeps its existing settle.

## Constraints

- Performance:
  - No new JavaScript, listeners or layers. The ink band is colour tokens, and sticky is CSS.
  - The ASCII field's cost doesn't change.
- **Accessibility:**
  - The heading order is the same (h2 Approach, h2 Insights).
  - Text on ink meets contrast: ink `#ECEAE4` and graphite `#9A978F` on `#101010`.
  - The sticky header doesn't cover the list: it sits in its own column.
  - Focus rings are unchanged.
- **Reduced motion and phones:** nothing new to hold back. The scene already goes still there.

## Verification

- **e2e (new spec, `e2e/home-rhythm.spec.ts`), in Chromium and WebKit:**
  - Approach's background is ink (`rgb(16, 16, 16)` in light) and its heading is ink-coloured.
  - The Approach heading is at least 1.6× the size of other section titles on desktop, sits on one line, and doesn't overflow at 375px.
  - On desktop, the Insights title stays in view while the list scrolls past, and the list starts right of the title column.
  - On a phone, the Insights header is above the list.
  - The ASCII field's glyphs on the band are light, not dark.
- **The rest of the suite:** no new failures beyond the baseline, plus `design-rules` (labels, arrows) and `layout`.
- **Pictures:** before and after of Approach and Insights, in light and dark, on desktop and phone.
- **Scroll check:** headed Chromium with GPU over the home page. Approach and Insights stay at 60fps.
- **Checks:** lint, `tsc`, `check:ledger`, build.
- **DESIGN.md §5:** one sentence on the home rhythm (one ink band, one oversized word, one aside section).
