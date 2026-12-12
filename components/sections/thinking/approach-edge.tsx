"use client"

import { useEffect, useRef } from "react"
import { useAmbientMode } from "@/hooks/use-ambient-still"
import { edgeCells, edgeGlyph, edgeProgress } from "@/lib/ink-edge"
import { STEP_TITLES } from "./approach-steps"

/**
 * The Approach band opens and closes on a skyline of letter cells
 * (lib/ink-edge.ts). Each edge is a strip of the band's own padding: at the
 * top, ink rises through paper as the band arrives; at the foot, paper rises
 * into the ink as it leaves. The letters are the band's own step titles.
 *
 * Driven by scroll position alone, so scrolling back reverses it. Listens only
 * while a strip is near the screen. Reduced motion and a low battery hold one
 * finished frame. Decorative: aria-hidden.
 */

const TEXT = STEP_TITLES.join(" · ").toUpperCase() + " · "

type Side = "top" | "bottom"
// Where each edge's line has to climb to for the edge to be complete, as a
// share of the viewport's height.
const END: Record<Side, number> = { top: 0.33, bottom: 0.4 }
const STILL: Record<Side, number> = { top: 1, bottom: 0.5 }

function Edge({ side, mode }: { side: Side; mode: "live" | "still" | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const strip = ref.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!strip || !canvas || !ctx || !mode) return

    let paper = ""
    let ink = ""
    let font = ""
    let cell = 14
    let w = 0
    let h = 0
    let drawn = -1
    let raf = 0

    const colours = () => {
      const band = strip.parentElement!
      // The page's paper, from outside the band; the band's own ink.
      paper = getComputedStyle(document.body).backgroundColor
      ink = getComputedStyle(band).backgroundColor
      drawn = -1
    }
    const measure = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      const box = strip.getBoundingClientRect()
      w = box.width
      h = box.height
      cell = innerWidth < 768 ? 12 : 14
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const family = getComputedStyle(document.body).getPropertyValue("--ff-mono").trim()
      font = `500 ${Math.round(cell * 0.72)}px ${family ? `${family}, ` : ""}ui-monospace, Menlo, monospace`
      strip.dataset.cell = String(cell)
      drawn = -1
    }

    // The base colour fills the strip; the advancing one rises from its foot.
    const draw = (p: number) => {
      if (p === drawn || !w || !h) return
      drawn = p
      strip.dataset.progress = String(p)
      const base = side === "top" ? paper : ink
      const rise = side === "top" ? ink : paper
      const cols = Math.ceil(w / cell)
      const rows = Math.ceil(h / cell)
      const oy = h - rows * cell
      const g = edgeCells(cols, rows, p)
      ctx.fillStyle = base
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = rise
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) if (g[r * cols + c] & 1) ctx.fillRect(c * cell, oy + r * cell, cell, cell)
      ctx.font = font
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const v = g[r * cols + c]
          if (!(v & 2)) continue
          const ch = edgeGlyph(c, r, TEXT)
          if (ch === " ") continue
          ctx.fillStyle = v & 1 ? base : rise
          ctx.fillText(ch, c * cell + cell / 2, oy + r * cell + cell / 2 + 0.5)
        }
    }

    const now = () => {
      if (mode === "still") return STILL[side]
      const r = strip.getBoundingClientRect()
      const line = side === "top" ? r.top : r.bottom
      return Math.round(edgeProgress(line, innerHeight, END[side]) * 100) / 100
    }
    const frame = () => {
      raf = 0
      draw(now())
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }

    colours()
    measure()
    schedule()

    // Resizing the canvas clears it, and observers run after this frame's
    // animation callbacks, so redraw here or the frame paints an empty strip.
    const ro = new ResizeObserver(() => {
      measure()
      draw(now())
    })
    ro.observe(strip)
    const mo = new MutationObserver(() => {
      colours()
      schedule()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })

    // Scroll is read only while the strip is near the screen.
    let listening = false
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[entries.length - 1]
        const near = e.isIntersecting && mode === "live"
        if (near && !listening) {
          addEventListener("scroll", schedule, { passive: true })
          schedule()
        } else if (!near && listening) removeEventListener("scroll", schedule)
        listening = near
      },
      { rootMargin: "400px 0px" },
    )
    io.observe(strip)

    return () => {
      io.disconnect()
      ro.disconnect()
      mo.disconnect()
      if (listening) removeEventListener("scroll", schedule)
      cancelAnimationFrame(raf)
    }
  }, [mode, side])

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-ink-edge={side}
      className={side === "top" ? "ink-edge ink-edge-top" : "ink-edge ink-edge-bottom"}
    >
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  )
}

export function ApproachEdges() {
  const mode = useAmbientMode("anywhere")
  return (
    <>
      <Edge side="top" mode={mode} />
      <Edge side="bottom" mode={mode} />
    </>
  )
}
