# Approach field: richer blues, a warm spark, a picture per step

**Why.** The Approach ASCII field reads flat: every glyph is one blend from
lavender to white on the blue band, and the picture never changes. The owner
wants it richer and more colourful, with no cost to performance.

**Approaches considered.**
- A. Richer blues only: stays inside Ledger's one-accent rule.
- **B. Richer blues plus one warm spark (chosen by the owner):** a blue range
  from a deep navy shadow through lavender and cyan to white, and a warm amber
  only on the thing being moved or decided at that moment.
- C. Full colour: most colourful, but it risks the generic template look
  PRODUCT.md warns against.

**Design.**
- `AsciiField` takes an optional `tones` (colour stops, low to high, chosen by
  a cell's `a`) and `spark` (a warm colour, chosen by a new `w` on a cell).
  Fields that pass neither look exactly as before. The colours live in the
  glyph atlas, drawn once per theme, so per-frame cost doesn't change.
- Approach passes blue tones (navy shadow, lavender, cyan, white) and an amber
  spark. The scene gives each part a tone: shadows deep, contours cyan,
  highlights white; the tile being placed and the star being filled are warm.
- Each of the six steps has its own picture, over the same moving ground.
  Hovering a step turns the field into that step's picture (the field's
  existing decode blend); leaving the list returns to the main scene.
  1. Identify what cannot move: fixed pins (warm) while tiles drift around.
  2. Map the moving parts: a flow of nodes and one branch; a dot (warm) runs it.
  3. Choose the smallest proof: nested frames shrink to one small warm block.
  4. Prototype the risk: sketch, wireframe and phone side by side; the risky
     control (warm) pulses.
  5. Make alignment concrete: two bubbles meet in one shared card (warm edge).
  6. Systematise what works: one master tile (warm) stamps a grid of copies.
- The ground is computed once per frame however many pictures are drawing.

**Unchanged.** Desktop pointers only, on screen only, 20fps, one still frame
under reduced motion and on touch, the heading kept quiet, decorative
(aria-hidden). DESIGN.md's colour section gains the one exception.

**Proof.** Script time per second while the section runs, measured on a
production build before and after, with the pointer moving and steps hovered.
