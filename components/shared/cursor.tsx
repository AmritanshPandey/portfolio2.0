"use client"

import { useEffect, useRef, useCallback } from "react"
import { follow } from "@/lib/frame-pace"

const RING_SIZE = 30
const DOT_SIZE  = 6
const IBEAM_W   = 12
const IBEAM_H   = 24
const IMG_W     = 300
const IMG_H     = 210

type CursorState = "default" | "link" | "card" | "text" | "image"

/** True when the element directly contains selectable, non-whitespace text. */
function hasDirectText(el: Element | null): boolean {
  if (!el) return false
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === 3 && node.textContent && node.textContent.trim().length > 0) {
      return true
    }
  }
  return false
}

const RING_SCALE: Record<CursorState, number> = {
  default: 1,
  link:    1.5,
  card:    1,
  text:    1,
  image:   0,
}

// Share of the remaining distance covered per 60Hz frame (see follow()).
const LERP     = 0.20
const SCALE_LR = 0.16
const LERP_IMG = 0.30

export function FancyCursor() {
  const dotRef   = useRef<HTMLDivElement>(null)
  const ringRef  = useRef<HTMLDivElement>(null)
  // Pill refs
  const pillRef      = useRef<HTMLDivElement>(null)
  const pillCardRef  = useRef<HTMLDivElement>(null)
  const labelSpanRef = useRef<HTMLSpanElement>(null)
  const ibeamRef     = useRef<SVGSVGElement>(null)
  // Image preview refs
  const imgPosRef  = useRef<HTMLDivElement>(null)
  const imgCardRef = useRef<HTMLDivElement>(null)
  const imgElRef   = useRef<HTMLImageElement>(null)

  const rafRef = useRef(0)

  const mx = useRef(-400);  const my = useRef(-400)
  const rx = useRef(-400);  const ry = useRef(-400)
  const irx = useRef(-400); const iry = useRef(-400)
  const currentScale = useRef(RING_SCALE.default)
  const targetScale  = useRef(RING_SCALE.default)
  const activeState  = useRef<CursorState>("default")
  const activeLabel  = useRef<string | undefined>(undefined)

  const applyState = useCallback((state: CursorState, labelOrSrc?: string) => {
    const ring     = ringRef.current
    const dot      = dotRef.current
    const pillCard = pillCardRef.current
    const labelEl  = labelSpanRef.current
    const ibeam    = ibeamRef.current
    const imgCard  = imgCardRef.current
    const imgEl    = imgElRef.current
    if (!ring || !dot || !pillCard || !labelEl || !ibeam || !imgCard || !imgEl) return
    // Moving within the same kind of target changes nothing; skip the writes.
    if (state === activeState.current && labelOrSrc === activeLabel.current) return

    activeState.current = state
    activeLabel.current = labelOrSrc
    targetScale.current = RING_SCALE[state]

    const showPill    = state === "card"
    const showIbeam   = state === "text"
    const showDotRing = state === "default" || state === "link"
    const showImage   = state === "image"

    ring.style.opacity      = showDotRing ? "1" : "0"
    dot.style.opacity       = showDotRing ? "1" : "0"
    ibeam.style.opacity     = showIbeam   ? "1" : "0"
    pillCard.style.opacity  = showPill    ? "1" : "0"
    pillCard.style.transform = showPill
      ? "translateX(-50%) translateY(-50%) scale(1)"
      : "translateX(-50%) translateY(-50%) scale(0.7)"
    imgCard.style.opacity   = showImage   ? "1" : "0"
    imgCard.style.transform = showImage   ? "scale(1)" : "scale(0.88)"

    if (state === "card"  && labelOrSrc) labelEl.textContent = labelOrSrc
    if (state === "image" && labelOrSrc && imgEl.getAttribute("data-src") !== labelOrSrc) {
      imgEl.setAttribute("data-src", labelOrSrc)
      imgEl.src = labelOrSrc
    }

    ring.style.background  = "transparent"
    ring.style.borderColor = state === "link" ? "var(--accent)" : "rgba(120,118,112,0.45)"
  }, [])

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const dot      = dotRef.current
    const ring     = ringRef.current
    const pillCard = pillCardRef.current
    const ibeam    = ibeamRef.current
    const imgCard  = imgCardRef.current
    if (!dot || !ring || !pillCard || !ibeam || !imgCard) return

    // Hide the native cursor only while the custom cursor is mounted and active.
    const root = document.documentElement
    root.classList.add("custom-cursor")

    let visible = false
    dot.style.opacity     = "0"
    ring.style.opacity    = "0"
    pillCard.style.opacity = "0"
    imgCard.style.opacity  = "0"

    const revealIfNeeded = () => {
      if (visible) return
      const s = activeState.current
      if (s === "default" || s === "link") {
        dot.style.opacity  = "1"
        ring.style.opacity = "1"
      } else if (s === "text") {
        ibeam.style.opacity = "1"
      } else if (s === "image") {
        imgCard.style.opacity = "1"
      }
      visible = true
    }

    const onMove = (e: MouseEvent) => {
      mx.current = e.clientX
      my.current = e.clientY
      revealIfNeeded()
      startLoop()
    }

    const onOver = (e: PointerEvent) => {
      const el      = e.target as HTMLElement
      const imgEl   = el.closest("[data-cursor-image]")
      const card    = el.closest("[data-cursor-card]")
      const link    = el.closest("a,button,[role='button'],input,textarea,select,label")
      if (imgEl) {
        const src = imgEl.getAttribute("data-cursor-image") || ""
        applyState("image", src)
      } else if (card) {
        const label = card.getAttribute("data-cursor-label") || "View"
        applyState("card", label)
      } else if (link) {
        applyState("link")
      } else if (hasDirectText(el)) {
        applyState("text")
      } else {
        applyState("default")
      }
      // A new target may change the ring's size; let it ease there.
      startLoop()
    }

    const onLeave = () => {
      dot.style.opacity      = "0"
      ring.style.opacity     = "0"
      pillCard.style.opacity = "0"
      ibeam.style.opacity    = "0"
      imgCard.style.opacity  = "0"
      imgCard.style.transform = "scale(0.88)"
      visible = false
    }
    const onEnter = () => revealIfNeeded()

    // When the last frame ran; 0 after a rest, so the pause isn't counted.
    let last = 0
    const tick = (now: number) => {
      const dt = last ? now - last : 0
      last = now
      const ringShare = follow(LERP, dt)
      const imgShare = follow(LERP_IMG, dt)
      rx.current  += (mx.current - rx.current)  * ringShare
      ry.current  += (my.current - ry.current)  * ringShare
      irx.current += (mx.current - irx.current) * imgShare
      iry.current += (my.current - iry.current) * imgShare

      currentScale.current += (targetScale.current - currentScale.current) * follow(SCALE_LR, dt)

      const pill   = pillRef.current
      const imgPos = imgPosRef.current
      const half   = RING_SIZE / 2

      ring.style.transform  = `translate3d(${rx.current - half}px,${ry.current - half}px,0) scale(${currentScale.current})`
      dot.style.transform   = `translate3d(${mx.current - DOT_SIZE / 2}px,${my.current - DOT_SIZE / 2}px,0)`
      ibeam.style.transform = `translate3d(${mx.current - IBEAM_W / 2}px,${my.current - IBEAM_H / 2}px,0)`

      if (pill)   pill.style.transform   = `translate3d(${rx.current}px,${ry.current}px,0)`
      if (imgPos) imgPos.style.transform = `translate3d(${irx.current}px,${iry.current}px,0)`

      // Once everything has caught up with the pointer, stop: a still mouse
      // costs nothing, and the next move starts the loop again.
      const settled =
        Math.abs(mx.current - rx.current) < 0.1 &&
        Math.abs(my.current - ry.current) < 0.1 &&
        Math.abs(mx.current - irx.current) < 0.1 &&
        Math.abs(my.current - iry.current) < 0.1 &&
        Math.abs(targetScale.current - currentScale.current) < 0.001
      if (settled) {
        rx.current = irx.current = mx.current
        ry.current = iry.current = my.current
        currentScale.current = targetScale.current
      }
      if (!settled && document.visibilityState === "visible") {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        rafRef.current = 0
        last = 0
      }
    }

    const startLoop = () => {
      if (!rafRef.current && document.visibilityState === "visible") {
        rafRef.current = requestAnimationFrame(tick)
      }
    }

    const stopLoop = () => {
      if (!rafRef.current) return
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
      last = 0
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") stopLoop()
      else startLoop()
    }

    startLoop()
    window.addEventListener("mousemove",     onMove,  { passive: true })
    document.addEventListener("pointerover", onOver)
    document.addEventListener("mouseleave",  onLeave)
    document.addEventListener("mouseenter",  onEnter)
    document.addEventListener("visibilitychange", onVisibilityChange)

    return () => {
      root.classList.remove("custom-cursor")
      stopLoop()
      window.removeEventListener("mousemove",     onMove)
      document.removeEventListener("pointerover", onOver)
      document.removeEventListener("mouseleave",  onLeave)
      document.removeEventListener("mouseenter",  onEnter)
      document.removeEventListener("visibilitychange", onVisibilityChange)
    }
  }, [applyState])

  return (
    // Touch screens and reduced motion never show the cursor; its layers stay
    // out of the page there (globals.css), so nothing fixed or blended sits
    // over a phone's scroll.
    <div data-cursor-layers style={{ display: "contents" }}>
      {/* Dot — zero lag */}
      <div
        ref={dotRef}
        aria-hidden className="pointer-events-none fixed top-0 left-0 z-[1001]"
        style={{
          width:        DOT_SIZE,
          height:       DOT_SIZE,
          borderRadius: 0,
          background:   "white",
          mixBlendMode: "difference",
          willChange:   "transform",
          transform:    "translate3d(-400px,-400px,0)",
          transition:   "opacity 0.12s ease",
        }}
      />

      {/* I-beam — custom text-select cursor, zero lag */}
      <svg
        ref={ibeamRef}
        width={IBEAM_W}
        height={IBEAM_H}
        aria-hidden className="pointer-events-none fixed top-0 left-0 z-[1001]"
        style={{
          mixBlendMode: "difference",
          willChange:   "transform",
          transform:    "translate3d(-400px,-400px,0)",
          opacity:      0,
          transition:   "opacity 0.12s ease",
        }}
      >
        <line x1={IBEAM_W / 2} y1="2.5" x2={IBEAM_W / 2} y2={IBEAM_H - 2.5} stroke="white" strokeWidth="1.5" />
        <path
          d={`M${IBEAM_W / 2 - 3.5} 2.5 Q${IBEAM_W / 2} 2.5 ${IBEAM_W / 2 + 3.5} 2.5 M${IBEAM_W / 2 - 3.5} ${IBEAM_H - 2.5} Q${IBEAM_W / 2} ${IBEAM_H - 2.5} ${IBEAM_W / 2 + 3.5} ${IBEAM_H - 2.5}`}
          stroke="white"
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
        />
      </svg>

      {/* Ring — lerped */}
      <div
        ref={ringRef}
        aria-hidden className="pointer-events-none fixed top-0 left-0 z-[1000]"
        style={{
          width:        RING_SIZE,
          height:       RING_SIZE,
          borderRadius: 0,
          border:       "1px solid rgba(120,118,112,0.45)",
          willChange:   "transform",
          transform:    "translate3d(-400px,-400px,0) scale(1)",
          transition:   "border-color 0.15s ease, background 0.15s ease, opacity 0.12s ease",
        }}
      />

      {/* Pill position anchor — follows lerped ring position */}
      <div
        ref={pillRef}
        aria-hidden className="pointer-events-none fixed top-0 left-0 z-[1002]"
        style={{ willChange: "transform", transform: "translate3d(-400px,-400px,0)" }}
      >
        {/* Pill — shown only in card state */}
        <div
          ref={pillCardRef}
          style={{
            position:       "absolute",
            top:            0,
            left:           0,
            opacity:        0,
            transform:      "translateX(-50%) translateY(-50%) scale(0.85)",
            transition:     "opacity 0.18s ease, transform 0.18s ease",
            borderRadius:   2,
            minWidth:       64,
            height:         28,
            display:        "flex",
            alignItems:     "center",
            justifyContent: "center",
            background:     "var(--foreground)",
          }}
        >
          <span
            ref={labelSpanRef}
            style={{
              color:         "var(--background)",
              fontFamily:    "var(--font-mono)",
              fontSize:      12,
              fontWeight:    400,
              letterSpacing: 0,
              paddingLeft:   12,
              paddingRight:  12,
              whiteSpace:    "nowrap",
              userSelect:    "none",
            }}
          >
            View
          </span>
        </div>
      </div>

      {/* Image preview position anchor — faster lerp, sits above cursor */}
      <div
        ref={imgPosRef}
        aria-hidden className="pointer-events-none fixed top-0 left-0 z-[1003]"
        style={{ willChange: "transform", transform: "translate3d(-400px,-400px,0)" }}
      >
        <div
          ref={imgCardRef}
          style={{
            position:     "absolute",
            bottom:       20,
            left:         -(IMG_W / 2),
            width:        IMG_W,
            height:       IMG_H,
            borderRadius: 2,
            overflow:     "hidden",
            border:       "1px solid var(--border)",
            opacity:      0,
            transform:    "scale(0.88)",
            transition:   "opacity 0.22s ease, transform 0.30s cubic-bezier(0.22,1,0.36,1)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgElRef}
            alt=""
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>
      </div>
    </div>
  )
}
