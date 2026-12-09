"use client"

import { useEffect, useRef } from "react"

import { cn } from "@/lib/utils"
import { createWaves } from "./ascii-waves"

export interface AsciiFlowBackgroundProps {
  className?: string
  /** Overall opacity of the glyph field (0–1). */
  opacity?: number
  /** Width/height of one character cell, in px. Smaller = denser ASCII. */
  cellSize?: number
  /** Glyph font size in px. Defaults to ~cellSize for a tight grid. */
  fontSize?: number
  /** Brightness ramp, dark → light. The classic ASCII dither ramp. */
  chars?: string
  /** Base glyph colour (the resting field). CSS var name (--x) or colour value. */
  colorLightVar?: string
  colorDarkVar?: string
  /** Accent colour the brightest glyphs light up towards. */
  accentLightVar?: string
  accentDarkVar?: string
  /** Animation speed multiplier. */
  speed?: number
  /**
   * Optional image to dither in real time (true "dither media"). When set, the
   * field samples the image luminance instead of the procedural flow. Falls back
   * to the flow field while loading or on error.
   */
  src?: string
  /** Draw one frame and hold it: a still ASCII texture. */
  still?: boolean
  /** Frames per second while animating (default 60). */
  fps?: number
  /** CSS variable holding the glyph font family, e.g. a next/font variable. */
  fontVar?: string
  /** Cap on the canvas's device-pixel ratio (default 2). */
  maxDpr?: number
  /**
   * "flow" (default): the drifting plasma, or `src` dithered. "waves": a sea of
   * swell lines rising and falling towards a horizon (see ascii-waves.ts);
   * `cellSize` is then the column pitch and `fontSize` the front crest's size.
   */
  shape?: "flow" | "waves"
  /**
   * Waves only: the water answers a mouse or pen, rising and glinting under
   * it and ringing out from quick strokes. Ignored when still.
   */
  interactive?: boolean
}

const DEFAULT_RAMP = " .:-=+*#%@"

/**
 * An animated ASCII / dither field rendered to canvas — the "dither media" look.
 * Each character cell reads a brightness signal and maps it onto an ASCII ramp;
 * bright cells light up towards the accent. By default the brightness is a
 * procedural flow field (a drifting domain-warped plasma) so it needs no source
 * media; pass `src` to dither an actual image instead.
 *
 * Theme-aware (re-reads CSS variables when `.dark` toggles), static under
 * prefers-reduced-motion, and self-pausing off-screen and in hidden tabs. Drop
 * it into any `position: relative` parent or use it as a `<BackgroundBand>`
 * layer. `shape="waves"` draws the footer's sea instead of the flow field.
 */
export function AsciiFlowBackground({
  className,
  opacity = 1,
  cellSize = 12,
  fontSize,
  chars = DEFAULT_RAMP,
  colorLightVar,
  colorDarkVar,
  accentLightVar,
  accentDarkVar,
  speed = 1,
  src,
  still = false,
  fps = 60,
  fontVar,
  maxDpr = 2,
  shape = "flow",
  interactive = false,
}: AsciiFlowBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || still
    const ramp = chars.length > 0 ? chars : DEFAULT_RAMP
    const glyph = fontSize ?? cellSize
    const family = fontVar ? getComputedStyle(document.body).getPropertyValue(fontVar).trim() : ""
    const fontFamily = `${family ? `${family}, ` : ""}ui-monospace, SFMono-Regular, Menlo, monospace`
    const font = `${glyph}px ${fontFamily}`
    const sea = shape === "waves" ? createWaves(cellSize, glyph) : null
    sea?.setFont(fontFamily)

    let cols = 0
    let rows = 0
    let width = 0
    let height = 0
    let dpr = 1

    // Normalise any CSS colour (incl. oklch theme vars) to {r,g,b,a} so we can
    // interpolate base → accent per cell and render reliably across browsers.
    const probe = document.createElement("canvas")
    probe.width = probe.height = 1
    const pctx = probe.getContext("2d", { willReadFrequently: true })
    type RGBA = { r: number; g: number; b: number; a: number }
    const toRGBA = (value: string): RGBA => {
      if (!pctx) return { r: 115, g: 115, b: 115, a: 1 }
      pctx.clearRect(0, 0, 1, 1)
      pctx.fillStyle = "#000"
      pctx.fillStyle = value
      pctx.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = pctx.getImageData(0, 0, 1, 1).data
      return { r, g, b, a: a / 255 }
    }
    // Tokens are read where the canvas sits, not at the page root, so a layer
    // inside a scoped palette (the footer on the ink band) draws in it.
    const resolve = (nameOrColor: string | undefined, fallback: string) => {
      const raw = nameOrColor?.startsWith("--")
        ? getComputedStyle(canvas).getPropertyValue(nameOrColor).trim()
        : nameOrColor ?? ""
      return toRGBA(raw || fallback)
    }

    const colors = {
      base: { r: 115, g: 115, b: 115, a: 1 } as RGBA,
      accent: { r: 52, g: 211, b: 153, a: 1 } as RGBA,
    }
    const refreshColors = () => {
      const dark = document.documentElement.classList.contains("dark")
      colors.base = resolve(dark ? colorDarkVar : colorLightVar, "#737373")
      colors.accent = resolve(dark ? accentDarkVar : accentLightVar, dark ? "#34d399" : "#059669")
      const rgb = ({ r, g, b }: RGBA) => `rgb(${r}, ${g}, ${b})`
      sea?.setColors(rgb(colors.base), rgb(colors.accent))
      stamps.clear()
    }

    // The flow's glyphs come from an atlas: each glyph in each colour is
    // drawn once with fillText, then stamped with drawImage, which costs a
    // fraction as much per cell. Colours stay exact: a stamp is keyed by its
    // glyph and its rounded rgb. Rebuilt when the size, theme or font changes.
    const ATLAS_COLS = 32
    const ATLAS_SLOTS = ATLAS_COLS * 12
    const atlas = document.createElement("canvas")
    const actx = atlas.getContext("2d")
    const stamps = new Map<number, number>()
    let slot = 0
    const resetAtlas = () => {
      stamps.clear()
      slot = Math.ceil((glyph * dpr * 2.2) / 2) * 2
      atlas.width = slot * ATLAS_COLS
      atlas.height = slot * (ATLAS_SLOTS / ATLAS_COLS)
      if (!actx) return
      // Set the text the way the field's canvas has it: sizing a canvas
      // resets it to start-aligned text on the alphabetic baseline, drawn
      // from the cell centre. The slot is wide enough for the glyph either way.
      actx.font = `${glyph * dpr}px ${fontFamily}`
      actx.textAlign = "start"
      actx.textBaseline = "alphabetic"
    }
    const stamp = (key: number, ch: string, fill: string) => {
      if (!actx || stamps.size >= ATLAS_SLOTS) return -1
      const i = stamps.size
      const x = (i % ATLAS_COLS) * slot
      const y = Math.floor(i / ATLAS_COLS) * slot
      actx.clearRect(x, y, slot, slot)
      actx.fillStyle = fill
      actx.fillText(ch, x + slot / 2, y + slot / 2)
      stamps.set(key, i)
      return i
    }

    // Optional source image, sampled into a tiny offscreen buffer that matches
    // the cell grid so reads are O(1) per cell.
    let sample: { data: Uint8ClampedArray; w: number; h: number } | null = null
    let img: HTMLImageElement | null = null
    if (src) {
      img = new Image()
      img.crossOrigin = "anonymous"
      img.onload = () => buildSample()
      img.src = src
    }
    const buildSample = () => {
      if (!img || !img.complete || img.naturalWidth === 0 || cols === 0 || rows === 0) return
      const off = document.createElement("canvas")
      off.width = cols
      off.height = rows
      const octx = off.getContext("2d", { willReadFrequently: true })
      if (!octx) return
      // cover-fit the image into the grid
      const scale = Math.max(cols / img.naturalWidth, rows / img.naturalHeight)
      const dw = img.naturalWidth * scale
      const dh = img.naturalHeight * scale
      octx.drawImage(img, (cols - dw) / 2, (rows - dh) / 2, dw, dh)
      sample = { data: octx.getImageData(0, 0, cols, rows).data, w: cols, h: rows }
    }

    const build = () => {
      const rect = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
      width = rect.width
      height = rect.height
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.max(1, Math.ceil(width / cellSize))
      rows = Math.max(1, Math.ceil(height / cellSize))
      buildSample()
      sea?.resize(width, height, dpr)
      if (!sea) resetAtlas()
    }

    // Brightness at grid cell (cx, cy) in 0..1.
    const brightness = (cx: number, cy: number, time: number) => {
      if (sample) {
        const i = (cy * sample.w + cx) * 4
        const lum = (sample.data[i] * 0.299 + sample.data[i + 1] * 0.587 + sample.data[i + 2] * 0.114) / 255
        // Gentle animated shimmer over the sampled image so it stays alive.
        return Math.min(1, lum * (0.85 + 0.15 * Math.sin(cx * 0.3 + cy * 0.25 + time)))
      }
      // Procedural flow: domain-warped plasma that drifts like dithered media.
      const x = cx * 0.12
      const y = cy * 0.16
      const warpX = Math.sin(y * 0.8 + time * 0.6) * 1.4
      const warpY = Math.cos(x * 0.7 - time * 0.5) * 1.4
      const wave =
        (Math.sin(x + warpX + time) +
          Math.sin(y + warpY - time * 0.8) +
          Math.sin((x + y) * 0.5 + time * 0.7) +
          Math.sin(Math.hypot(x - cols * 0.06, y - rows * 0.06) - time * 1.1)) /
        4 // -1..1
      return wave * 0.5 + 0.5
    }

    ctx.textAlign = "center"
    ctx.textBaseline = "middle"

    const draw = (t: number) => {
      const time = reduced ? 0 : (t / 1000) * speed
      if (sea) {
        sea.draw(ctx, time, opacity)
        return
      }
      ctx.clearRect(0, 0, width, height)
      ctx.font = font
      const half = cellSize / 2
      // Stamps are placed in device pixels, so a cell lands where fillText
      // would have drawn it.
      const step = cellSize * dpr
      const offset = half * dpr - slot / 2
      ctx.setTransform(1, 0, 0, 1, 0, 0)

      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          let b = brightness(cx, cy, time)
          b = Math.max(0, Math.min(1, b))
          // Contrast curve → sparse dark areas, dense bright clusters.
          const shaped = b * b * (3 - 2 * b)
          const idx = Math.min(ramp.length - 1, Math.floor(shaped * ramp.length))
          const ch = ramp[idx]
          if (ch === " ") continue

          // Blend base → accent by brightness; alpha rises with brightness.
          const mix = shaped * shaped
          const r = Math.round(colors.base.r + (colors.accent.r - colors.base.r) * mix)
          const g = Math.round(colors.base.g + (colors.accent.g - colors.base.g) * mix)
          const bl = Math.round(colors.base.b + (colors.accent.b - colors.base.b) * mix)
          ctx.globalAlpha = opacity * (0.18 + shaped * 0.82)
          const key = idx * 16777216 + ((r << 16) | (g << 8) | bl)
          const i = stamps.get(key) ?? stamp(key, ch, `rgb(${r}, ${g}, ${bl})`)
          if (i >= 0) {
            ctx.drawImage(
              atlas,
              (i % ATLAS_COLS) * slot, Math.floor(i / ATLAS_COLS) * slot, slot, slot,
              Math.round(cx * step + offset), Math.round(cy * step + offset), slot, slot
            )
          } else {
            // Atlas full: draw this cell directly.
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            ctx.fillStyle = `rgb(${r}, ${g}, ${bl})`
            ctx.fillText(ch, cx * cellSize + half, cy * cellSize + half)
            ctx.setTransform(1, 0, 0, 1, 0, 0)
          }
        }
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalAlpha = 1
    }

    let raf = 0
    let running = false
    let lastDraw = 0
    const frameMs = 1000 / fps
    const loop = (t: number) => {
      if (t - lastDraw >= frameMs - 1) {
        lastDraw = t
        draw(t)
      }
      raf = requestAnimationFrame(loop)
    }
    // The sea's pointer: listened for only while the sea runs, against a
    // cached box that a scroll or resize clears. The canvas itself takes no
    // pointer events, so the page under it keeps them.
    let box: DOMRect | null = null
    const forget = () => {
      box = null
    }
    const onPointer = (e: PointerEvent) => {
      if (!sea || e.pointerType === "touch") return
      box ??= canvas.getBoundingClientRect()
      const x = e.clientX - box.left
      const y = e.clientY - box.top
      // The band fades in from its top edge; the pointer may stir it from just above.
      sea.pointer(x >= 0 && x <= width && y >= -24 && y <= height ? x : null, y)
    }
    const onLeave = () => sea?.pointer(null)
    const listen = (on: boolean) => {
      if (!sea || !interactive) return
      const method = on ? "addEventListener" : "removeEventListener"
      window[method]("pointermove", onPointer as EventListener, { passive: true })
      window[method]("scroll", forget, { passive: true })
      window[method]("blur", onLeave)
      document.documentElement[method]("pointerleave", onLeave)
      if (!on) onLeave()
    }

    const start = () => {
      if (running || reduced) return
      running = true
      raf = requestAnimationFrame(loop)
      listen(true)
    }
    const stop = () => {
      if (running) listen(false)
      running = false
      cancelAnimationFrame(raf)
    }

    // Runs only while on screen in a visible tab.
    let onScreen = true
    const update = () => {
      if (onScreen && document.visibilityState !== "hidden") start()
      else stop()
    }

    let disposed = false
    refreshColors()
    build()

    // Draw now rather than on the first animation frame, so the canvas is
    // never blank while handing over from a still frame to the live one.
    draw(reduced ? 0 : performance.now())
    update()
    // A web font may arrive after the first frame: draw it in the font.
    void document.fonts?.ready.then(() => {
      if (disposed) return
      sea?.repaint()
      stamps.clear()
      if (reduced) draw(0)
    })

    const ro = new ResizeObserver(() => {
      build()
      forget()
      if (reduced) draw(0)
    })
    ro.observe(canvas)

    const mo = new MutationObserver(() => {
      refreshColors()
      if (reduced) draw(0)
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })

    // Self-pause when scrolled off-screen or when the tab is hidden.
    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting
        update()
      },
      { threshold: 0 }
    )
    io.observe(canvas)
    document.addEventListener("visibilitychange", update)

    return () => {
      disposed = true
      stop()
      document.removeEventListener("visibilitychange", update)
      ro.disconnect()
      mo.disconnect()
      io.disconnect()
      if (img) img.onload = null
    }
  }, [
    opacity,
    cellSize,
    fontSize,
    chars,
    colorLightVar,
    colorDarkVar,
    accentLightVar,
    accentDarkVar,
    speed,
    src,
    still,
    fps,
    fontVar,
    maxDpr,
    shape,
    interactive,
  ])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn("absolute inset-0 h-full w-full", className)}
    />
  )
}
