"use client"

import { animate, inView, scroll } from "framer-motion"
import { useEffect } from "react"

/** How far a covered card eases back, and how dark it gets. */
const BACK = 0.08
const SHADE = 0.14
/** How far a picture is drawn in before its card pins, and settles from. */
const DRAW = 0.08
const EASE = [0.16, 1, 0.3, 1] as const

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/**
 * The deck's motion (desktop, live mode only; see work-deck-live.tsx). It
 * dresses the server-rendered cards in work-gallery.tsx and renders nothing.
 *
 * - As a card arrives its picture settles from slightly drawn in; as it is
 *   covered by the next, it scales back and darkens. Positions
 *   are measured once per resize, from each card's in-flow mark (a pinned
 *   card's own box has moved), so a scroll is arithmetic and two writes per
 *   card: transform and opacity only, which Safari and Chrome both composite.
 *   Scroll is read only while the deck is near the screen.
 * - A card still below the screen when this loads arrives on its first
 *   view: its words rise in, its picture opens from an inset.
 * - A card's loop plays while it is on screen, and pauses otherwise.
 */
export function WorkDeckMotion() {
  useEffect(() => {
    const deck = document.querySelector<HTMLElement>("[data-work-deck]")
    if (!deck) return
    const cards = Array.from(deck.querySelectorAll<HTMLElement>("[data-deck-card]"))
    const marks = Array.from(deck.querySelectorAll<HTMLElement>("[data-deck-mark]"))
    const scales = cards.map((c) => c.querySelector<HTMLElement>("[data-deck-scale]")!)
    const shades = cards.map((c) => c.querySelector<HTMLElement>("[data-deck-shade]")!)
    const pictures = cards.map((c) => c.querySelector<HTMLElement>("[data-work-frame] > *"))
    const stops: VoidFunction[] = []

    // Each card's cover, as a scroll range: from the next card's top
    // entering the screen to it pinning.
    // Each card's own arrival likewise: entering the screen to pinning.
    let ranges: Array<[number, number] | null> = []
    const measure = () => {
      ranges = cards.map((card, i) => {
        if (getComputedStyle(card).position !== "sticky") return null
        const at = marks[i].getBoundingClientRect().top + window.scrollY
        const pin = parseFloat(getComputedStyle(card).top) || 0
        return [at - window.innerHeight, at - pin]
      })
    }
    const progress = (r: [number, number] | null | undefined, y: number) => (r ? clamp01((y - r[0]) / (r[1] - r[0])) : 0)
    const apply = (y: number) => {
      cards.forEach((_, i) => {
        const covered = progress(ranges[i + 1], y)
        scales[i].style.transform = covered ? `scale(${1 - BACK * covered})` : ""
        shades[i].style.opacity = covered ? String(SHADE * covered) : ""
        const picture = pictures[i]
        if (picture && ranges[i]) picture.style.transform = `scale(${1 + DRAW * (1 - progress(ranges[i], y))})`
      })
    }

    measure()
    apply(window.scrollY)
    const ro = new ResizeObserver(() => {
      measure()
      apply(window.scrollY)
    })
    ro.observe(document.body)
    stops.push(() => ro.disconnect())

    stops.push(
      inView(
        deck,
        () => {
          scales.forEach((s) => (s.style.willChange = "transform"))
          pictures.forEach((s) => s && (s.style.willChange = "transform"))
          const stop = scroll((_: number, info: { y: { current: number } }) => apply(info.y.current))
          return () => {
            stop()
            scales.forEach((s) => (s.style.willChange = ""))
            pictures.forEach((s) => s && (s.style.willChange = ""))
          }
        },
        { margin: "200px 0px" },
      ),
    )

    // Arrivals, for cards not yet seen. One already on screen stays put.
    cards.forEach((card) => {
      if (card.getBoundingClientRect().top < window.innerHeight) return
      const words = Array.from(card.querySelectorAll<HTMLElement>("[data-deck-text] > div > *, [data-deck-text] > p"))
      const picture = card.querySelector<HTMLElement>("[data-deck-media] figure")
      words.forEach((w) => {
        w.style.opacity = "0"
        w.style.transform = "translateY(24px)"
      })
      if (picture) picture.style.clipPath = "inset(10% 8% 10% 8% round 4px)"
      stops.push(
        inView(
          card,
          () => {
            words.forEach((w, k) => animate(w, { opacity: 1, transform: "translateY(0px)" }, { duration: 0.8, delay: 0.08 + k * 0.07, ease: EASE }))
            if (picture) {
              animate(picture, { clipPath: "inset(0% 0% 0% 0% round 4px)" }, { duration: 1.1, ease: EASE }).then(() => {
                picture.style.clipPath = ""
              })
            }
          },
          { amount: 0.2 },
        ),
      )
      stops.push(() => {
        words.forEach((w) => {
          w.style.opacity = ""
          w.style.transform = ""
        })
        if (picture) picture.style.clipPath = ""
      })
    })

    deck.querySelectorAll<HTMLVideoElement>("[data-work-video]").forEach((video) => {
      stops.push(
        inView(
          video,
          () => {
            void video.play().catch(() => {})
            return () => video.pause()
          },
          { amount: 0.4 },
        ),
      )
    })

    return () => {
      stops.forEach((stop) => stop())
      scales.forEach((s) => (s.style.transform = ""))
      shades.forEach((s) => (s.style.opacity = ""))
      pictures.forEach((s) => s && (s.style.transform = ""))
    }
  }, [])

  return null
}
