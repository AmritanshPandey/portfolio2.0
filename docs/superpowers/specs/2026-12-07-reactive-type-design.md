# Reactive type: the hero statement gathers as you scroll

Part 2 of the visual upgrade. The order is: page transition (done, #94), reactive type, home rhythm, craft pass, gallery board, intro.

## Why
The site should read as award-level to hiring managers and design peers. Archivo's width axis is the site's most distinctive typographic asset, yet it is set once and never moves. If the type responds to the visitor, the page feels alive and specific to this site. It does that without decoration and without another AI-template effect.

## What it looks like
At the top of the home page the statement "Product design for / complex systems / people can trust." sets wide (`wdth` 112, as today).

As you scroll the hero away, each line compresses toward narrow (`wdth` 76), as if the page were gathering it up. The first line leads and the other two follow a step behind. The lines stay where they are; only their letterforms narrow. Scrolling back up widens them again, so the effect is tied to scroll position, not played once.

## Goals
- Scroll-linked width on the hero statement's three lines, on a desktop pointer (≥768px with a fine pointer; iPads stay still, as with the site's other ambient motion).
- No text rewrap and no layout shift: the heading's height and every line's position stay fixed.

## Non-goals
- Pointer-reactive letters (option B). This option was chosen to avoid competing with the hero's glass pane and dot field.
- Other headlines, the footer statement and phones. Phones keep `wdth` 88, still.

## Anti-goals
- A scroll fade-in or rise. This changes letter width only; the content is there from the start.
- Any jank in Safari while scrolling the hero.

## Constraints
- **CLAUDE.md performance rules:**
  - Listen to scroll only while the hero is on screen, using an IntersectionObserver.
  - Cache measurements and write to leaf elements only (each line's own `font-variation-settings`), never an inherited variable on a large subtree.
  - Throttle writes to one per animation frame.
- **No `next/dynamic` or Suspense under the root layout.**
- **Stillness:** reduced motion, low battery and slow Safari all stay at the static width. The site's `useAmbientMode("desktop")` already decides this.
- **Before hydration:** the server-rendered width is today's 112. Scripts only change it after load.

## Approaches
- **A. Scroll (chosen):** cheap and calm, and the lines can't rewrap because each is held on one line.
- **B. Pointer lens:** the classic award-site effect, but every letter becomes its own element, line lengths shift as you move, and it competes with the glass pane.
- **C. Both, on different headlines:** more effect, more work and more risk.

## Decided
- Only the hero statement reacts, on a desktop pointer.
- The width runs from 112 to 76.
- Progress is 0 at the top of the page and 1 when the statement's last line has passed under the nav. (Revised while building: the hero includes the portrait card, so "60% of the hero" had the gather happen off screen.)
- The lines are staggered: line n starts its change n × 0.1 later in progress, and each still reaches 76 by the end.
- The heading's height must not change.

## Left to the builder
- **Easing:** a gentle ease-out on progress, or linear.
- **Where the client code lives:** a small `lazyClient` island or a hook inside the existing hero client code, whichever fits the current hero structure.
- **Verification:**
  - e2e: 112 at the top; between 76 and 112 partway; 76 or less past the end; heading height unchanged; static under reduced motion; 88 on a 390px phone.
  - A frame-time check while scrolling the hero in WebKit and Chromium, plus real Safari if it will start a session.
