"use client"

import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion"
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import clsx from "clsx"
import { useAmbientMode } from "@/hooks/use-ambient-still"

/**
 * Cinematic scenes for a study (docs/superpowers/specs/2026-11-29-study-cinema-design.md).
 *
 * A scene is a tall block whose stage pins under the nav while the reader
 * scrolls through it; the scroll's progress through the block (0 to 1) drives
 * what is on the stage. The block's height and the pin are CSS (.cinema-block,
 * .cinema-stage in globals.css, desktop pointers only), so the page never
 * changes height once loaded; the motion is laid on top here.
 *
 * Motion runs only in live mode (useAmbientMode) and only while the block is
 * near the screen. Anywhere else (reduced motion, low battery, an iPad or a
 * phone) every scene rests at its end: everything shown, nothing moving.
 * Only transform, opacity and clip-path change, which Safari composites.
 */

interface Scene {
  progress: MotionValue<number>
  live: boolean
}

const SceneContext = createContext<Scene | null>(null)

function useScene(): Scene {
  const scene = useContext(SceneContext)
  // Outside a scene (or before one is live) a piece rests at its end.
  const still = useMotionValue(1)
  return scene ?? { progress: still, live: false }
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

/** Reads the page's scroll into `progress` while mounted: only while the
 *  block is near the screen. Positions are cached per resize. */
function SceneDriver({ block, progress }: { block: React.RefObject<HTMLDivElement | null>; progress: MotionValue<number> }) {
  const { scrollY } = useScroll()
  const range = useRef<[number, number]>([0, 1])

  useIsoLayoutEffect(() => {
    const el = block.current
    if (!el) return
    const measure = () => {
      const stage = el.firstElementChild as HTMLElement | null
      const pin = stage ? parseFloat(getComputedStyle(stage).top) || 0 : 0
      const top = el.getBoundingClientRect().top + window.scrollY
      const travel = Math.max(1, el.offsetHeight - (stage?.offsetHeight ?? 0))
      range.current = [top - pin, top - pin + travel]
      progress.set(clamp01((window.scrollY - range.current[0]) / (range.current[1] - range.current[0])))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(document.body)
    return () => ro.disconnect()
  }, [block, progress])

  useMotionValueEvent(scrollY, "change", (y) => {
    const [a, b] = range.current
    progress.set(clamp01((y - a) / (b - a)))
  })
  return null
}

/**
 * A pinned scene. `length` is how many screens of scroll it plays over.
 * Children are the stage: server-rendered content is welcome, and the
 * Cinema* pieces inside read this scene's progress.
 */
export function CinemaScene({
  length,
  className,
  stageClassName,
  children,
}: {
  length: number
  className?: string
  stageClassName?: string
  children: ReactNode
}) {
  const block = useRef<HTMLDivElement>(null)
  const progress = useMotionValue(1)
  const mode = useAmbientMode("desktop")
  const [near, setNear] = useState(false)
  const [pinned, setPinned] = useState(false)

  useEffect(() => {
    const el = block.current
    if (!el) return
    const check = () => setPinned(getComputedStyle(el.firstElementChild as Element).position === "sticky")
    check()
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "800px 0px" })
    io.observe(el)
    window.addEventListener("resize", check)
    return () => {
      io.disconnect()
      window.removeEventListener("resize", check)
    }
  }, [])

  const live = mode === "live" && pinned
  // Rest at the end whenever the scene isn't playing.
  useEffect(() => {
    if (!live) progress.set(1)
  }, [live, progress])

  return (
    <SceneContext.Provider value={{ progress, live }}>
      <div
        ref={block}
        data-cinema
        data-cinema-live={live || undefined}
        className={clsx("cinema-block", className)}
        style={{ ["--cinema-len" as string]: length } as CSSProperties}
      >
        <div className={clsx("cinema-stage", stageClassName)}>{children}</div>
      </div>
      {live && near && <SceneDriver block={block} progress={progress} />}
    </SceneContext.Provider>
  )
}

/** Rises and fades in over [from, to] of the scene. */
export function CinemaRise({
  from = 0,
  to = 0.3,
  y = 48,
  className,
  children,
}: {
  from?: number
  to?: number
  y?: number
  className?: string
  children: ReactNode
}) {
  const { progress, live } = useScene()
  const t = useTransform(progress, [from, to], [0, 1], { clamp: true })
  const opacity = useTransform(t, (v) => v)
  const translate = useTransform(t, (v) => (1 - v) * y)
  if (!live) return <div className={className}>{children}</div>
  return (
    <motion.div className={className} style={{ opacity, y: translate, willChange: "transform, opacity" }}>
      {children}
    </motion.div>
  )
}

/** Fades out (or in, with `invert`) over [from, to]. */
export function CinemaFade({
  from,
  to,
  invert = false,
  className,
  children,
}: {
  from: number
  to: number
  invert?: boolean
  className?: string
  children: ReactNode
}) {
  const { progress, live } = useScene()
  const opacity = useTransform(progress, [from, to], invert ? [0, 1] : [1, 0], { clamp: true })
  if (!live) return <div className={className} style={invert ? undefined : { opacity: 0 }}>{children}</div>
  return (
    <motion.div className={className} style={{ opacity }}>
      {children}
    </motion.div>
  )
}

/**
 * Grows from `start` (a fraction of its full size, anchored at `origin`) to
 * full size over [from, to], opening from a rounded inset as it goes.
 */
export function CinemaGrow({
  from = 0,
  to = 0.7,
  start = 0.42,
  origin = "100% 50%",
  className,
  children,
}: {
  from?: number
  to?: number
  start?: number
  origin?: string
  className?: string
  children: ReactNode
}) {
  const { progress, live } = useScene()
  const scale = useTransform(progress, [from, to], [start, 1], { clamp: true })
  if (!live) return <div className={className}>{children}</div>
  return (
    <motion.div className={className} style={{ scale, transformOrigin: origin, willChange: "transform" }}>
      {children}
    </motion.div>
  )
}

/** Lays each step at its share of [from, to]: a rise and a fade. */
function paintSteps(steps: HTMLElement[], p: number, from: number, to: number, y: number) {
  const n = steps.length
  if (!n) return
  const span = (to - from) / n
  steps.forEach((s, i) => {
    const t = clamp01((p - (from + i * span)) / (span * 1.4))
    s.style.opacity = String(t)
    s.style.transform = t < 1 ? `translateY(${((1 - t) * y).toFixed(1)}px)` : ""
  })
}

/**
 * Steps through the `[data-cinema-step]` elements inside, in order, across
 * [from, to]: each rises in at its slice. Server-rendered blocks mark their
 * own steps, so this needs no knowledge of their markup.
 */
export function CinemaSteps({
  from = 0.1,
  to = 0.8,
  y = 28,
  reverse = false,
  className,
  children,
}: {
  from?: number
  to?: number
  y?: number
  /** Build from the last step up (a stack from its base). */
  reverse?: boolean
  className?: string
  children: ReactNode
}) {
  const { progress, live } = useScene()
  const root = useRef<HTMLDivElement>(null)
  const steps = useRef<HTMLElement[]>([])

  useEffect(() => {
    const el = root.current
    if (!el || !live) return
    const found = Array.from(el.querySelectorAll<HTMLElement>("[data-cinema-step]"))
    const list = reverse ? found.reverse() : found
    steps.current = list
    for (const s of list) {
      s.style.transition = "none"
      s.style.willChange = "transform, opacity"
    }
    paintSteps(list, progress.get(), from, to, y)
    return () => {
      steps.current = []
      for (const s of list) s.style.transition = s.style.willChange = s.style.opacity = s.style.transform = ""
    }
  }, [live, reverse, progress, from, to, y])

  useMotionValueEvent(progress, "change", (p) => {
    if (live) paintSteps(steps.current, p, from, to, y)
  })

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  )
}

/** A number counting from `from` to `to` over [start, end]; screen readers
 *  hear only the final value. */
export function CinemaCount({ from, to, start = 0.2, end = 0.7 }: { from: number; to: number; start?: number; end?: number }) {
  const { progress, live } = useScene()
  const out = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const p = live ? progress.get() : 1
    if (out.current) out.current.textContent = String(Math.round(from + (to - from) * clamp01((p - start) / (end - start))))
  }, [live, progress, from, to, start, end])

  useMotionValueEvent(progress, "change", (p) => {
    if (live && out.current) out.current.textContent = String(Math.round(from + (to - from) * clamp01((p - start) / (end - start))))
  })

  return (
    <>
      <span className="sr-only">{to}</span>
      <span ref={out} aria-hidden>
        {to}
      </span>
    </>
  )
}

/** Slides the reel's track and brings the cell nearest the centre forward. */
function paintReel(track: HTMLElement | null, cells: HTMLElement[], travel: number, p: number) {
  const n = cells.length
  if (!track || n < 2) return
  track.style.transform = `translate3d(${(-p * travel).toFixed(1)}px,0,0)`
  cells.forEach((c, i) => {
    const d = Math.min(1, Math.abs(p * (n - 1) - i))
    c.style.transform = `scale(${(1 - 0.14 * d).toFixed(3)})`
    c.style.opacity = (1 - 0.45 * d).toFixed(3)
  })
}

/**
 * A sideways reel: the items slide left across the scene, and the one nearest
 * the centre comes forward. At rest (not live) the items sit side by side.
 */
export function CinemaReel({ items, label }: { items: { key: string; label: string; node: ReactNode }[]; label: string }) {
  const { progress, live } = useScene()
  const track = useRef<HTMLDivElement>(null)
  const cells = useRef<HTMLElement[]>([])
  const travel = useRef(0)

  useIsoLayoutEffect(() => {
    const el = track.current
    if (!el || !live) return
    const list = Array.from(el.children) as HTMLElement[]
    cells.current = list
    const measure = () => {
      travel.current = list.length > 1 ? list[list.length - 1].offsetLeft - list[0].offsetLeft : 0
      paintReel(el, list, travel.current, progress.get())
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      ro.disconnect()
      cells.current = []
      el.style.transform = ""
      for (const c of list) c.style.transform = c.style.opacity = ""
    }
  }, [live, progress])

  useMotionValueEvent(progress, "change", (p) => {
    if (live) paintReel(track.current, cells.current, travel.current, p)
  })

  if (!live)
    return (
      <div role="group" aria-label={label} className="grid gap-6 md:grid-cols-3">
        {items.map((it) => (
          <div key={it.key} role="img" aria-label={it.label} className="min-w-0">
            {it.node}
          </div>
        ))}
      </div>
    )

  return (
    <div role="group" aria-label={label} className="w-full overflow-hidden">
      <div ref={track} className="flex gap-[4vw] px-[19vw]" style={{ willChange: "transform" }}>
        {items.map((it) => (
          <div key={it.key} role="img" aria-label={it.label} className="w-[62vw] min-w-0 shrink-0 origin-center">
            {it.node}
          </div>
        ))}
      </div>
    </div>
  )
}
