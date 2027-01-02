---
name: Amritansh Pandey — Portfolio
description: "Ledger": the portfolio as a settlement statement. Paper, ink, one ultramarine accent, a ruled 12-column sheet, and type that carries hierarchy through width.
colors:
  paper: "#F2F0EB"
  ink: "#111111"
  graphite: "#5C5A55"
  rule: "#D6D2C9"
  ultramarine: "#2E3CFF"
  sheet: "#F8F7F3"
  night: "#101010"
  night-ink: "#ECEAE4"
  night-graphite: "#9A978F"
  night-rule: "#2B2A27"
  night-ultramarine: "#8C93FF"
typography:
  display:
    fontFamily: "Archivo (wdth 112–116), ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(3rem, 9.1vw, 9.5rem) hero · clamp(2.5rem, 6.4vw, 7rem) page"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "-0.045em"
  section:
    fontFamily: "Archivo (wdth 114)"
    fontSize: "clamp(2.125rem, 5.4vw, 5.5rem)"
    fontWeight: 800
    lineHeight: 0.94
    letterSpacing: "-0.04em"
  body:
    fontFamily: "Archivo (wdth 100)"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Martian Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    letterSpacing: "0"
    note: "sentence case, tabular figures, never uppercase-tracked"
rounded:
  default: "2–4px (near-square); product mockups keep their own radii via [data-keep-radius] or .fintech-system"
spacing:
  gutter: "clamp(20px, 4.2vw, 72px)"
  col-gap: "clamp(16px, 1.7vw, 28px)"
  container: "1560px"
  section-y: "clamp(96px, 11vw, 184px)"
motion:
  ease-settle: "cubic-bezier(0.2, 0.8, 0.2, 1)"
  ease-out: "cubic-bezier(0.16, 1, 0.3, 1)"
  durations: "120 / 180 / 240 / 420 / 720 / 1000ms"
---

# Design System: Ledger

## 1. Concept

The portfolio is set like a settlement statement: every claim itemised, every
number aligned, every section opened by a rule. Precision is the personality.
It is payments-native without payments clichés (no cards, coins or gradients),
and it reads the way a hiring manager scans: references on the left, the line
item, the outcome.

Light paper is the default sheet; night is the same sheet inverted (toggle in
the nav). Tokens live in `app/globals.css` under "LEDGER · TOKENS".

## 2. Colour

- **Paper, ink, graphite, rule** carry everything. Contrast on paper: ink 16.6:1,
  graphite 6.1:1. Hairline rules (`--border`) are decoration, not text.
- **Ultramarine** is the only accent (5.8:1 on paper; `#8C93FF` on night). It
  marks one thing at a time: an active nav item, a hover answer, the full stop
  in the hero, a status mark. It is also the main action's fill (`--action`,
  the same blue in both themes) and the ground of two sections, the **blue
  band** (see Layout). No other large area is filled with it, never a gradient.
- Product mockups (bank cards, the fintech kit, PlanR screens) may use their own
  palettes; they are someone else's interface.
- Stock gradient placeholders are rendered greyscale (system override in
  `globals.css`) until real screenshots replace them.

## 3. Type

- **Archivo** (variable, `wdth` axis) is the whole voice. Width carries the
  hierarchy: display sets expanded (`wdth` 112–116), reading text normal
  (`wdth` 100), and the phone hero condenses (`wdth` 88) so each line of the
  statement holds on one line. The statement is static: no rotating words.
- **Martian Mono** sets references, dates, roles, captions and labels, always
  with tabular figures and in sentence case. Uppercase letter-spaced eyebrows
  are retired; a system override converts any legacy instance.
- Use the `type-*` classes (hero, page, section, case, card, prose, meta) rather
  than ad hoc sizes. No text below 11px (`npm run check:type`).

## 4. Layout

- `.ledger` is the sheet (container + gutters); `.ledger-grid` the 12 columns.
- Sections open with an ink rule (`.rule-ink`, drawn on entry), then the title
  hung left with its intro set against it on the right.
- The long scroll has a rhythm, not one interval: `Section` takes
  `space="tight" | "default" | "loose"` for the air above it, and a few
  sections break the shared header on purpose. Approach keeps its heading
  sticky on the left while the steps scroll past on the right.
- One sheet of paper, with two exceptions, both full-bleed sections with their
  own scoped tokens; anything drawn inside reads its tokens from where it sits.
  - The **blue band** (`bg="blue"`, `.blue-band`): white on solid ultramarine,
    the same in both themes. Two places only: the home page's Approach and the
    close (the footer, on every page). Inside it the accent and the main action
    are white, and ASCII is drawn in a paler blue (`--glyph`) so white leads.
    Approach's ASCII field is the one place with more colour: a range of blues
    (navy shadow, lavender, cyan, white) and one warm amber spark, only on the
    thing being moved or decided at that moment. Pointing at a step turns the
    field into that step's picture.
  - The **ink band** (`.ink-band`): the night tokens, for each case study's key
    decision (`CsSection variant="ink"`). On the night theme it lifts to a
    raised sheet.
- The home page alternates loud and quiet after the deck: one blue band
  (Approach, whose heading is the same section header as the rest), and one
  section laid out aside (Insights, `Section
  layout="aside"`: the header sticky in columns 1–4, the list in 5–12). The
  rest stay plain sheets. Don't add a second of any of these to the home page.
- The gallery is a board on a desktop pointer (`GalleryBoard`, maths in
  `lib/gallery-board.ts`): a full-bleed frame onto loose columns of the real
  pictures and coded screens the studies already draw, dragged around with a
  short glide. Filters dim tiles, never remove them. Phones, iPads, narrow
  windows and reduced motion keep the grid. Only real work goes on it: no
  placeholder tiles, and no screen twice.
- Case studies are staged as scenes (`components/study/cinema.tsx`, spec
  `docs/superpowers/specs/2026-11-29-study-cinema-design.md`): a chapter's
  stage pins under the nav while its scroll plays a picture growing, a reel
  sliding, layers building or figures landing; quiet editorial chapters sit
  between the loud ones. The pin is CSS on desktop pointers; the motion runs
  in live mode only, transform, opacity and clip-path only, and everything
  rests at its end elsewhere. Every study opens with its frame growing
  into the product (`StudyOpening`); Agent Pay and Honasa keep their own
  pinned device scenes for The work.
- The **proof strip** (`ProofStrip`) sits straight after the hero: four
  outcomes set large in expanded display type, each in a hairline-ruled cell
  that leads to its case study, then a mono line naming where the work was
  done. Four across from lg, two by two below. Every figure is one a case
  study already states (`lib/data/proof.ts`, checked by
  `lib/proof.test.mjs`); none is added for the strip.
- Selected work is a deck (`work-gallery.tsx`): one card per study, pinned
  under the nav a little lower than the last, so the next slides up over it
  and the edges beneath show. The stacking is CSS (sticky, md and up); on a
  desktop pointer in live mode the covered card eases back to 0.92 and dims,
  and each picture settles from slightly drawn in as its card pins
  (`work-deck-motion.tsx`, Framer, transform and opacity only, tied to the
  scroll).
  Phones read the cards as a column. A card's picture is `WorkFrame`, the
  same frame as the study's hero and the "next" link: a study's `media` in
  `lib/data/work.ts` (a muted loop with a poster, or an image, under
  `public/work/<slug>/`), or until then a placeholder with its reference.
- Explorations and Insights share one grammar: ruled line items, a specimen
  on the left where there is one, entries on the right, and the other rows
  receding on hover (`.work-index` / `.work-row`). Specimen frames take
  Ledger's 4px corner; the mockups inside keep their own.
- **Show the working** (`WorkingScope`): a switch in a bar that stays in reach
  over the work list opens a note under each row: Pressure, My call, Cost, in
  the case study's own words (`working` in `lib/data/work.ts`). The notes are
  plain text in the page, opened by CSS, and sit outside the row's link.
- Case-study reading columns start at column 4 (`.ledger-offset`, `CsSection`),
  leaving a left rail open. Lists are ruled line items, not card grids.
- Cards are rare: a raised sheet (`--surface-1`) only for specimens and mockups.

## 5. Motion

Motion explains; it doesn't decorate. Content does not fade or rise in as it
scrolls into view: a block is simply there, as printed (the old settle is
retired; `data-settle` attributes remain only as markers). What moves does so
because it shows something: a case-study scene playing with the scroll, the
work deck stacking, a state changing on hover or press. The hero runs a short
rise in pure CSS on load and stays legible if the animation never runs.

The hero statement holds its set width as you scroll: it does not narrow,
shrink or otherwise react to the scroll (the old gather is retired).

Moving between sections is the ink wipe, the site's one page transition: ink
(#101010 in both themes) rises over the old page with a 2px ultramarine line
leading it (260ms), then carries on up and off to uncover the new one
(320ms). Opening or leaving a study keeps the study frame's morph with a
quick fade instead (`nav-kind.tsx` marks those). Reduced motion swaps pages
instantly. Nothing else may start a view transition: no Suspense or
`next/dynamic` under the root layout. Page transitions finish within 0.7s
(`e2e/motion.spec.ts`).

The first visit plays the wipe once, as an intro (`first-visit-intro.tsx`):
the home page opens under the same ink with the name, then the ink lifts off
with its ultramarine line as the hero lands, about 1.5s in all. Any click,
key or wheel lifts it at once. Only on a first full load of the home page,
never under reduced motion, never twice in a browser (`ap:intro` in local
storage, decided by the head script before first paint). It's the site's only
intro: no loaders, no counters.

Arrows (↗) mean the link leaves the site: another site, an email, a file.
Links within the site carry none; they answer hover by underlining or turning
ultramarine. A small mono label sits above a heading only when it carries
information (a role, a category and read time, a step in a sequence), never
as a number for its own sake.

The hero has one ambient layer, **the dot field** (`HeroField`): a fine screen
of tiny ink dots packed 8px apart, one even tone, filling the hero from the
hero rule down and fading out over its last 96px into the next section.
On a desktop pointer it becomes the **pixel wake** (`WakeField`, WebGL): the
cells the cursor passes turn into near-touching 7px square pixels, so the sheet
briefly reads as a pixel mosaic, and they step back down through three ink
levels to dots as the wake fades; a click sends a soft ring of ultramarine
pixels through the same grid. On the first visit of a session it draws one
stroke across the statement by itself, shortly after it starts, so the reader
learns the page answers the pointer; any real move takes over; phones get
nothing extra. It draws only while something moves. It loads
only when the page is idle on a desktop pointer; phones, touch, iPads (even
with a trackpad), low battery, reduced motion, and any browser that can't hold
~36fps get the same dot screen as a static CSS texture, and never download the
shader.

The portrait is a plain photo on the hero's glass pane (see Glass plates).

The gallery header has the other ambient layer, **the ASCII field**
(`GalleryAscii`): graphite glyphs in the site's mono drifting at 30fps, the
brightest clusters lighting up in ultramarine, hanging from the header rule
and dissolving below. It follows the dot field's rules (`lib/motion-budget.ts`):
a still frame on phones, iPads, low battery and reduced motion, and on phones
it keeps to the right edge, away from the text.

The footer has the third, **the sea** (`FooterSea`): swell lines of graphite
tildes in the mono running from a faded horizon down to the foot of the page,
closer together and calmer far away. Each line rises and falls with the water
under it and hides the swells behind it, with a face of fading full stops
below; the highest front crests glint ultramarine, a glyph or two at a time.
It is the same ASCII renderer as the gallery's (`AsciiFlowBackground`,
`shape="waves"`; geometry in `lib/ascii-sea.ts`), runs at 30fps only while on
screen in a visible tab, and costs about 1ms a frame at phone width (about
3ms on a wide desktop). Being that light, it is the one ambient layer that
also moves on phones and iPads
(`useAmbientStill("anywhere")`); reduced motion and a low battery get a still
frame, and plugging back in lets it move again.

Elsewhere motion is a response, not a performance: a gliding nav underline,
row hover that dims siblings and runs a specimen's mechanism, the work
deck easing back as you read down it, a 420ms
cross-dissolve between routes (View Transitions). Apart from these ambient
layers, nothing loops for attention. Ink rules are strings: on a desktop pointer, sweeping
across one catches it, bends it toward the pointer (18px at most), and it
slips free and rings flat in about a second, lit ultramarine by how hard it
was plucked (`RulePluck`, physics in `lib/pluck.ts`). Only pointer movement
plucks; scrolling a rule past the pointer never does.

Sound is on by default: one plucked note per release (synthesised, no audio
files), rising in pitch down the page. Browsers hold all audio until a gesture,
so it starts with the visitor's first click, tap or key press. The wave-mark
square beside the theme toggle turns it off, and that choice is remembered
across visits (localStorage). It only exists where rules can be plucked.
One more sound is the hero's chime: a click that sends a ring through the
hero's dots sounds a soft bell (a sine with quiet overtones, a gentle attack
and a long, mellowing fade), each click the next note of a ten-note tune, and
after ten a new tune; three tunes in turn (`lib/hero-chime.ts`). Every note is
in the rules' scale, so a chime never clashes with a pluck. Sound
answers the visitor's own hand, never the page moving by itself.
Every animation has a `prefers-reduced-motion`
path (the settle never arms, hero animations are off, the dot field is static,
Framer Motion is globally skipped).

Devices in case studies exist to show a screen. They share one scroll timeline
(`lib/device-motion.ts`): the iPhone always faces the reader, the MacBook opens
and the view moves in to its display, the iPhone Duo shows its cover screen and
unfolds. The screen is ready as the device pins, then it holds still. No
controls, no spin.

## 6. Controls

- `.btn-ink` (solid ultramarine rectangle, ink on hover; white on the blue
  band) for the one primary action; `.btn-line` (ruled outline on glass, inverts on hover) for secondary.
- Text links use `.link-underline` (hairline that thickens and turns ultramarine).
- Filters are mono text buttons with an ultramarine underline when active.
- Glass (`.glass`) only for the layer that floats over content: the nav bars,
  the phone menu button and `.btn-line`. The page's own paper at 76%, blurring
  what passes under it, with a bright 1px top edge (`--glass-edge`; the nav's
  toggles carry the edge alone, `.glass-edge`). No refraction, and never glass
  on glass: the phone menu button sits on the bar as plain paper with the edge.
  A 14px blur, kept modest because the fixed nav re-blurs on every scroll
  frame. Solid where the browser can't blur or the reader asks for reduced
  transparency.
- Glass plates (`.glass-plate`, `<GlassPlate>`) are the one place content goes
  glass: the hero's one pane holding the portrait, the intro and both actions,
  so the dot grid frosts under it instead of running through it. Paper at 55%,
  a 10px blur, a light rim, a faint inner shade, an outer hairline and a
  specular sheen across the top-left; Ledger's 4px corners, no drop shadow, no
  refraction. The glass is alive on a desktop pointer: a soft highlight
  follows the pointer and the rim brightens nearest it, on a leaf layer
  (`.glass-glow`, `--px`, `--py`, `--glass-hot`) so moving the light restyles
  nothing else. The pane leans toward the pointer (`<TiltPane>`, 4°, the photo
  drifting a few px against it), and the two actions lean toward a nearby
  pointer (`<Magnetic>`). It is the one soft object on the sheet: a 20px corner
  (the portrait inside, 12px), so it reads as a pane laid over the paper. All of it is
  plain transforms; with reduced motion it stays still. An outline button on
  the plate does not blur a second time. Cards, sections and the primary action never go glass.
- No pills, no drop shadows (a system override removes arbitrary shadows
  outside mockups).

## 7. Focus

Owner decision (2026-10): do not add or extend keyboard focus-ring styling.
Existing focus styles stay as they are.

## 8. Signature details

Square ultramarine home mark; half-filled square theme toggle; wave-mark
square sound toggle; pluckable ink rules; square cursor with a mono label; ink-thumb scrollbar; ultramarine text selection; ink sheet
favicon with an ultramarine mark; a ruled 404 in the same voice as the site.
