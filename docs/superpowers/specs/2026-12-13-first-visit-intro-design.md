# First-visit intro: the first wipe

## Why

This is item 6, the last of the visual-upgrade series. The owner wants a short intro the first time someone lands on the site. The site already has a signature gesture: the ink wipe between pages (#94). The intro is that same gesture played once, on arrival, so a visitor's first impression is the site's own move rather than a generic preloader.

## What the visitor sees

- **The opening:** on their first full page load of the home page, the screen opens under ink (`#101010`, in both themes), covering the nav too.
- **The words:** two lines rise in, centred:
  - "Amritansh Pandey"
  - "Senior UX Designer", in mono and muted (the site's own title wording)
- **The lift:** at about 1s the ink lifts off the top in about 420ms, led by the 2px ultramarine line along its bottom edge, the same line as on the page wipe.
- **The hero:** its existing entrance (the rule draws, the lines rise, the rest follows) is delayed so it plays as the ink uncovers it.
- **Length:** about 1.5s in all.
- **Skipping:** any click, tap or key lifts the ink at once.
- **Afterwards:** it's over and cleaned up. Coming back to the home page later in the same visit, or on any later visit in that browser, plays nothing.

## Where it doesn't play

- Landing on any page other than the home page, or on a link to one of its sections (`/#work`).
- A tab opened in the background. It isn't marked seen, so it plays when the visitor opens the tab and loads the page again.
- Reduced motion.
- No script, or no storage (private modes that throw on `localStorage`). No blank screen is possible: the intro only exists once a script has said it should.
- Any later visit in a browser that's seen it.

## How (decided)

- **The decision, in the head script before first paint.** The inline `<head>` script that already adds `.js` also checks the conditions. If they hold, it records `localStorage["ap:intro"] = "1"` at once, so a reload mid-intro doesn't replay it. It then sets two classes:
  - `html.intro` for the ink;
  - `html.intro-hero` for the delays that make the nav and the hero wait for the lift.

  A returning visitor never sees a flash of ink.
- **The overlay is server-rendered in the layout,** outside `<main>`, whose transform would pin a fixed layer to the page. It's `display: none` unless `html.intro`. CSS draws all the motion, as transform and opacity only.
- **A small inline script right after the overlay drives the running animations** (Web Animations API). It runs as the page is read, not after the app wakes up, so a slow phone behaves like a fast one:
  - A click, key or wheel before the lift jumps the ink and everything landing under it forward to the lift, played a little faster.
  - Once the ink is lifting, it carries on: it never drops back.
  - When the lift ends, `intro` goes. `intro-hero` goes only once the hero has landed, because clearing a delay mid-flight snaps an animation to its end.
- **The test suite marks the intro as seen for every test except the intro's own,** so other tests never meet the ink.

## Approaches considered

- **A. The first wipe (chosen).** It reuses the site's own gesture and is short.
- **B. A loading counter.** Nothing loads on a static site, so the number would be fake, and it's the template look the owner avoids.
- **C. A slower hero entrance only.** Too close to what's there to read as an intro.

## Left to the builder

The exact easing (reuse `--ease-out` and `--ease-settle`), the type sizes (the hero's display face for the name, `ledger-label`-style mono for the line), and the skip's lift length (about 300ms).

No device gating beyond reduced motion. Unlike the canvas fields, this is one transformed layer and two lines of text, cheap on any device.
