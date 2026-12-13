# Gallery: the interface board

## Why

Item 5 of the visual-upgrade series. The gallery calls itself "the interface board", but below its featured card it's a plain 4:3 grid of five pictures. A board you drag around and then open into a preview is a classic award-site moment, and it fits the page's own heading. The owner picked option A: fill the board with the coded screens the site already draws, so dragging always turns up more real work. No new images or copy.

## What the visitor sees (desktop)

- **Unchanged:** the header, the ASCII field and the featured card.
- **The board replaces the grid** below the filter chips. It is a full-bleed frame, `min(78svh, 820px)` tall, onto a board of loose columns that is wider and taller than the frame. The ground is the page's paper with a faint ledger grid.
- **Tiles (11):**
  - The five real pictures: PartnerBank Demo Builder, Commerce Operations Hub, Fintech AI Interface System, Execution Planning System, Design Tokens Workspace.
  - Six coded screens already shown on the site:
    - PartnerBank's Heritage Trust and Verde Bank skins (`BankScreen`)
    - Dror's factory dashboard (`DashboardMock`) and SOS sketch (`SosSketch`)
    - The email builder's Outlook table (`OutlookTable`) and before/after (`BuilderShift`)
  - Three pictures are captures of coded screens (the North Bank skin, the Honasa brand cards, the email anatomy). Found while building, so those screens aren't on the board twice.
  - Each tile has a small caption (title and category) under it. A coded tile's title is a short label naming the screen ("SOS screen", "From HTML to blocks"); its preview text is the study's own caption, word for word.
- **Layout:** five columns of different widths, each starting at a different height. Tiles stack with auto heights, so they never overlap whatever their content.
- **Panning:**
  - Drag anywhere on the board, with a short momentum glide after release.
  - A trackpad's sideways swipe pans sideways. Vertical wheel and trackpad scroll still scroll the page.
  - The board stops at its edges.
  - It opens centred on the board.
  - A "Reset view" control next to the shot count glides back to the start.
- **Opening a tile:**
  - A click without a drag opens the existing dark preview. A drag never opens one.
  - A coded tile's preview shows the screen larger, with "Open the study" linking to its case study.
- **Filters** (All, Web App, Systems, Mobile) dim the tiles that don't match to about 20% instead of removing them, so the board never reshuffles. The count shows the number of matching tiles.
- **Keyboard:** Tab reaches every tile in reading order. A focused tile is panned into view, and Enter opens it.

## Elsewhere

- **Phones, coarse pointers, and windows narrower than 1024px** keep today's grid of the five pictures.
- **Reduced motion** also keeps the grid (decided in the conversation).

Which view shows is decided by CSS media queries on server-rendered markup, so there's no layout jump. The hidden view is `display: none`, so it's out of the accessibility tree and its lazy images don't load.

## Rules and constraints

- **Performance (CLAUDE.md):**
  - Pointer listeners live on the board frame only.
  - The transform is written to one leaf element, the board.
  - A requestAnimationFrame loop runs only during momentum or the reset glide.
  - Rects are measured on resize, not per move.
- No `next/dynamic` or Suspense, and no `transition-all`. Focus-ring styling is not changed.
- Ledger corners (4px or less) apply to board chrome. The mockups inside tiles keep their own radii (`data-keep-radius`).
- Don't add an arrow to "Open the study", since it's an internal link (DESIGN.md: arrows only point out).

## Approaches considered

- **A. Real pictures plus the site's coded screens (chosen).** A board worth dragging, with nothing invented.
- **B. The five pictures alone.** The board would be barely bigger than the screen, so dragging would feel like a gimmick.
- **C. Hold the board** until more screen exports exist.
- **Placement:** fixed absolute positions were rejected, because the coded screens have fluid heights and could overlap. Columns can't overlap.

## Left to the builder

The column widths and offsets, the momentum friction, each coded tile's plate width and ground, and the exact category for each coded tile. The categories are:
- **Systems:** the skins.
- **Web App:** the dashboard, the Outlook table and the before/after.
- **Mobile:** the SOS sketch.
