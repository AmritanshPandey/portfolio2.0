# Approach: the ink comes in and goes out in cells

## Why

The owner pointed at cnsl404.com, where a light section gives way to a dark one through a ragged skyline of square, letter-sized cells that climbs as you scroll, and the dark section breaks back up into paper the same way on its way out. Approach is the home page's one ink band (#97), and it already holds an ASCII field in Martian Mono. A cell edge reads as that field spilling past the band, so it belongs to this site, not to the reference.

## What the visitor sees

- **Top edge (in).** The band starts with a strip of paper about `clamp(96px, 12vw, 208px)` tall. As the band's top climbs from the foot of the screen to about a third of the way down, ink columns rise up through the strip. Each column is one cell wide and has its own height and timing, so the edge is a skyline. Around the frontier, some cells hold a letter (light on ink, dark on paper), and a few cells come loose on either side.
- **Bottom edge (out).** It mirrors the top. The band ends with the same strip. As the band's foot climbs from the foot of the screen to about 40% of the way down, paper columns rise into it, so the ink hangs down in stalactites and recedes as you keep scrolling.
- **Letters.** These are the six step titles ("Identify what cannot move" and the rest), uppercase, laid along rows so fragments of real words show. No new copy.
- **Cells.** Square, 14px on desktop and 12px below 768px, with Martian Mono glyphs, in the page's paper colour and the band's ink colour. Dark theme works the same way: the page's paper is #101010 and the band's is #1A1A19.
- **Motion.** It's a pure function of scroll position, so scrolling back up reverses it exactly. Nothing is timed.
- **Still.** With reduced motion or a low battery, both edges hold one finished frame (the top fully risen, the bottom about half risen).

## Rules and constraints

- The edges stay inside the band (the added strips), so no neighbouring content is ever covered. Explorations ends right where the band starts.
- DESIGN.md §5 bans scroll fade-ins for content. This moves a boundary, not content: no word waits on it.
- Performance (CLAUDE.md): it listens to scroll only while a strip is within reach of the screen (IntersectionObserver), reads the strip's position once per frame, and redraws one canvas per edge only when progress changes. No new libraries.
- Decorative: `aria-hidden`.
- The footer and the other pages are unchanged. DESIGN.md §4 gets a line saying the home page's ink band opens and closes on a cell edge, and that it's the only one.

## Approaches considered

- **A. Canvas strips inside the band (chosen).** Full control of cells, letters and loose cells, and cheap to draw.
- **B. CSS mask with a scroll timeline.** Cheaper, but no letters, and those are what tie the edge to the ASCII field.
- **C. Extend the ASCII field's canvas.** One drawing, but it tangles with the heading's quiet area and the field's frame loop.
- **Placement.** Overlapping the neighbouring sections was rejected because it would cover the end of Explorations and Insights' rule.

## Built as

- `components/sections/thinking/approach-edge.tsx` (client): `ApproachEdges` renders a top and a bottom strip. The skyline maths is in a pure function, so it can be unit-tested.
- `Section` gets an `edges` slot: rendered as direct children of the `<section>`, with each padding grown by `--ink-edge`.
- `app/page.tsx`: Approach passes `<ApproachEdges />`.
- Tests: an e2e spec for the strips' presence and size, the top edge low before and risen after scrolling, the bottom edge rising, the reverse on scroll back, the still frame under reduced motion, no overflow at 390px, and the neighbours' content not covered. A unit test for the skyline function's range and monotonicity.

## Left to the builder

Noise shape, the loose-cell probability, and exact progress ranges, tuned by eye against the reference screenshots.

## Amended 2026-12-13

The skyline of letter cells read as noise, took too much room and vanished on the night theme. The edge is now an ordered (Bayer 8×8) dither of square cells with no letters, in strips of `clamp(56px, 7vw, 112px)`, with a shorter foot. On the night theme there are no strips: the band keeps straight edges.
