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

## Rolled out (2026-11-30)

All five studies use the scenes. Each opens with `StudyOpening` (in `study-scene.tsx`): the hero's frame grows into that study's product picture.

| Study | Opening picture | Problem | The call (ink) | The work | Impact |
|---|---|---|---|---|---|
| PartnerBank | North Bank banking screen | fan-out | layers build | three-skin reel | figures land, 31 counts from 8 |
| Agent Pay | anxiety curve | the three problem layers step in | the curve grows | unchanged: live demo and Duo device scene | four figures land (normal size: four don't fit large) |
| Honasa | three brand product cards | fan-out | layers build | unchanged: three pinned device scenes | figures land |
| Dror | manager dashboard | the three acts step in | validation figures land | reel: consumer SOS app, then enterprise dashboard | figures land |
| Email Builder | the email built from four blocks | the client grid | the four levels build | the builder shift grows | figures land |

Only PartnerBank counts a number, because it is the only study with a stated start and end ("8 → 31"). Captions for the layers now say they build from the base or foundations.

Still open: `StudyNext` should grow its frame once the studies have real media.
