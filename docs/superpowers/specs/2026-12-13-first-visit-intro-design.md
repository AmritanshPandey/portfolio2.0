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

- Landing on any page other than the home page.
- Reduced motion.
- When there's no script or no storage (private modes that throw on `localStorage`). No blank screen is possible: the intro only exists once a script has said it should.
- Any later visit in a browser that's seen it.

## How (decided)

- **The decision, in the head script before first paint:** the inline `<head>` script that already adds `.js` also checks the conditions. If they hold, it marks `<html class="intro">` and records `localStorage["ap:intro"] = "1"` at once, so a reload mid-intro doesn't replay it. A returning visitor never sees a flash of ink.
- **The overlay:** it's server-rendered in the home page, `display: none` unless `html.intro`. CSS does all the motion, as transform and opacity only.
- **The client piece:** a small component that, while `html.intro` is set:
  - turns a click or key into a skip;
  - removes the class when the lift ends, so a later client-side return home doesn't replay it.
- **Tests:** the test suite marks the intro as seen for every test except the intro's own, so other tests never meet the ink.

## Approaches considered

- **A. The first wipe (chosen).** It reuses the site's own gesture and is short.
- **B. A loading counter.** Nothing loads on a static site, so the number would be fake, and it's the template look the owner avoids.
- **C. A slower hero entrance only.** Too close to what's there to read as an intro.

## Left to the builder

The exact easing (reuse `--ease-out` and `--ease-settle`), the type sizes (the hero's display face for the name, `ledger-label`-style mono for the line), and the skip's lift length (about 300ms).

No device gating beyond reduced motion. Unlike the canvas fields, this is one transformed layer and two lines of text, cheap on any device.
