# Study cinema: case studies staged like a film

Date: 2026-11-29 · Status: piloted on PartnerBank (`/work/white-label-rfp`)
Builds on: `2026-11-27-study-structure.md` (the six chapters, unchanged).

## Why

The owner felt the case studies weren't Awwwards-worthy. They asked for changes to staging, motion, polish and feel, and to leave the content alone. Every chapter had the same weight (title, two sentences, a figure in the ruled grid), so nothing changed pace and no picture owned the screen.

## Decisions

- **Direction:** a mix of cinematic and editorial, weighted to cinematic. Most chapters get a pinned, full-bleed moment; the short version and Decisions stay editorial, as the quiet beats.
- **Pilot first:** PartnerBank is staged first. It rolls out to the other four studies once the owner has reviewed it.
- **Motion:** Framer Motion, the owner's choice over CSS scroll-driven animation and GSAP.
- **Content unchanged:** words, facts and visuals are copied as they were.
- **Ink bands:** one per study (The call). Impact stays on paper.
- **Length:** pins add about 5 screens of scroll in total.
- **Figures:** only stated numbers ever appear. "8 → 31" counts 31 up from 8; "~10 → ~3" and "1 file" land without counting.
- **Hero picture:** there's no video yet, so the opening grows into the PartnerBank banking screen (the North Bank skin).

## Approaches considered

| | Pros | Cons |
|---|---|---|
| CSS scroll-driven animation | Runs on the compositor; the smoothest in Safari 26 and Chrome | Firefox shows it at rest |
| **Framer Motion (chosen)** | Already used by the case studies; proven in this codebase | JavaScript runs on every scroll frame; mitigated (see below) |
| GSAP ScrollTrigger | The industry standard for pinned storytelling | A second ~70KB motion library; its pin spacers fight sticky layouts and view transitions |

## The page (PartnerBank)

| Scene | Length (screens) | What plays |
|---|---|---|
| Opening | 0.75 | The hero frame returns at the hero's right-column size and grows to fill the stage, turning from the placeholder into the banking screen |
| 01 Problem | 0.75 | The title and lede rise beside the "before" fan-out, which settles from 0.86 scale |
| 02 The call (ink) | 1 | The title rises; the four layers build from the base up |
| 03 The work | 1.25 | A sideways reel of the three brand skins; the one nearest the centre comes forward |
| 04 Decisions | not pinned | The three calls, ruled (as before) |
| 05 Impact | 0.75 | The figures land one at a time, large; 31 counts up from 8 |
| 06 Reflection | 0.5 | The lesson, set very large, rises in |

Content that doesn't play follows each scene in the flow of the page: the options and the "after" fan-out, the brand-skin slider, the bars, and the reflection rows.

The hero itself is unchanged and stays the view-transition target. Pinning the hero was dropped because its content is taller than a screen, so the opening scene picks its frame up instead.

## How it works

- **`components/study/cinema.tsx`** provides `CinemaScene` plus pieces that read the scene's progress:
  - `CinemaRise`, `CinemaFade` and `CinemaGrow`, built on Framer's `useTransform`.
  - `CinemaSteps`, which reveals the `[data-cinema-step]` elements a block marks, in order.
  - `CinemaReel`, the sideways reel.
  - `CinemaCount`, the counting number; screen readers hear only the final value.
- **`components/study/study-scene.tsx`** provides `StudyScene`, the chapter section (same id, label and ink option as `StudyChapter`) around a scene.
- **The layout is CSS** (`.cinema-block`, `.cinema-stage` in `globals.css`), on desktop pointers only. The page height never changes after load, so hash links and scroll restoration hold. The stage clears the nav, the chapter strip below xl, and the study bar.
- **Motion is live mode only** (`useAmbientMode("desktop")`). Scroll is read only while a scene is within 800px of the screen, from positions cached per resize.
- **At rest:** reduced motion, low battery, iPads and low-core Safari keep the pins, but every scene rests at its end. Phones read everything in the flow.
- **Only transform, opacity and clip-path change**, which Safari composites.

## Rolling out

Each study needs its own scene plan; reuse the pieces. Agent Pay and Honasa already have device scenes, which are pinned scenes of their own, so their plans should merge with those rather than stack a second pin beside them. `StudyNext` should grow its frame once the studies have real media.
