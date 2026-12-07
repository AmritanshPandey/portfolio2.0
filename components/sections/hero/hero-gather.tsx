"use client"

import { useEffect } from "react"
import { useAmbientMode } from "@/hooks/use-ambient-still"
import { gatherProgress, lineWidth } from "@/lib/hero-gather"

/**
 * The hero statement gathers as the hero scrolls away: each line narrows on
 * the width axis, the first leading (lib/hero-gather.ts). Only on a desktop
 * pointer with motion allowed and battery to spare (useAmbientMode); else
 * the lines keep the width globals.css sets. Scroll is read only while the
 * hero is on screen, the gather distance is cached (re-measured on resize),
 * and each frame writes at most one value per line, to that line alone.
 */
export function HeroGather() {
  const mode = useAmbientMode("desktop")

  useEffect(() => {
    if (mode !== "live") return
    const hero = document.getElementById("hero")
    const statement = hero?.querySelector<HTMLElement>(".hero-statement")
    const lines = Array.from(statement?.querySelectorAll<HTMLElement>(":scope > [data-hero-line]") ?? [])
    if (!hero || !statement || lines.length === 0) return

    // The scroll at which the statement's last line passes under the nav:
    // the gather runs over exactly the stretch where it is in view.
    const measure = () => {
      const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 64
      return statement.getBoundingClientRect().bottom + window.scrollY - nav
    }
    let distance = measure()
    let frame = 0
    const written = lines.map(() => NaN)

    const draw = () => {
      frame = 0
      const progress = gatherProgress(window.scrollY, distance)
      lines.forEach((line, i) => {
        const w = lineWidth(progress, i)
        if (w === written[i]) return
        written[i] = w
        line.style.fontVariationSettings = `"wdth" ${w}`
      })
    }
    const request = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const onResize = () => {
      distance = measure()
      request()
    }

    // Listen to scroll only while the hero is on screen; the frame it leaves
    // on is written as it goes, so the lines are gathered when it returns.
    let listening = false
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !listening) {
        listening = true
        window.addEventListener("scroll", request, { passive: true })
      } else if (!entry.isIntersecting && listening) {
        listening = false
        window.removeEventListener("scroll", request)
      }
      request()
    })
    observer.observe(hero)
    window.addEventListener("resize", onResize)
    draw()

    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", request)
      window.removeEventListener("resize", onResize)
      cancelAnimationFrame(frame)
      for (const line of lines) line.style.fontVariationSettings = ""
    }
  }, [mode])

  return null
}
