"use client"

import Image from "next/image"
import clsx from "clsx"
import { useEffect, useImperativeHandle, useRef, type Ref } from "react"
import { centredPan, clampPan, glide, isDrag } from "@/lib/gallery-board"
import type { ShotCategory } from "./shots"
import type { BoardColumn, BoardTile } from "./board-tiles"

export type GalleryBoardHandle = { reset: () => void }

type Pan = { x: number; y: number }

const EASE_OUT = (t: number) => 1 - Math.pow(1 - t, 3)
const RESET_MS = 600
/** How much room a tile brought into view by the keyboard gets from the frame's edge. */
const FOCUS_MARGIN = 48

/**
 * The interface board: a frame onto a bigger board of tiles that you drag
 * around. Pointer and wheel listeners sit on the frame only; the pan is
 * written as one transform on the board; the animation loop runs only while
 * the board glides.
 */
export function GalleryBoard({
  columns,
  active,
  onOpen,
  ref,
}: {
  columns: BoardColumn[]
  active: ShotCategory
  onOpen: (tile: BoardTile) => void
  ref?: Ref<GalleryBoardHandle>
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const state = useRef({
    pan: { x: 0, y: 0 } as Pan,
    frame: { w: 0, h: 0 },
    board: { w: 0, h: 0 },
    raf: 0,
    home: { x: 0, y: 0 } as Pan,
  })

  const write = (p: Pan) => {
    const s = state.current
    s.pan = clampPan(p.x, p.y, s.frame, s.board)
    if (boardRef.current) boardRef.current.style.transform = `translate3d(${s.pan.x}px, ${s.pan.y}px, 0)`
  }

  const stop = () => {
    cancelAnimationFrame(state.current.raf)
    state.current.raf = 0
  }

  /** Ease the pan to a point (the reset, or a tile the keyboard reached). */
  const glideTo = (to: Pan) => {
    stop()
    const from = { ...state.current.pan }
    const t0 = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / RESET_MS)
      const e = EASE_OUT(t)
      write({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e })
      state.current.raf = t < 1 ? requestAnimationFrame(step) : 0
    }
    state.current.raf = requestAnimationFrame(step)
  }

  useImperativeHandle(ref, () => ({ reset: () => glideTo(state.current.home) }))

  useEffect(() => {
    const frame = frameRef.current
    const board = boardRef.current
    if (!frame || !board) return
    const s = state.current

    let first = true
    let touched = false
    const measure = () => {
      s.frame = { w: frame.clientWidth, h: frame.clientHeight }
      s.board = { w: board.offsetWidth, h: board.offsetHeight }
      s.home = centredPan(s.frame, s.board)
      if (s.frame.w === 0) return
      if (first) {
        first = false
        write(s.home)
        frame.dataset.ready = "true"
        // Hidden until now, so the board's pictures were left lazy; fetch them.
        frame.querySelectorAll("img[loading=lazy]").forEach((img) => ((img as HTMLImageElement).loading = "eager"))
      } else {
        // Late fonts can change the coded tiles' heights: until the visitor
        // has moved the board, keep it centred.
        write(touched ? s.pan : s.home)
      }
    }
    const ro = new ResizeObserver(measure)
    ro.observe(frame)
    ro.observe(board)
    measure()

    // Drag. The pointer is captured only once a press turns into a drag, so a
    // plain click still lands on the tile under it.
    let press: { id: number; x: number; y: number; pan: Pan } | null = null
    let dragging = false
    let swallowClick = false
    let last = { x: 0, y: 0, t: 0 }
    let v = { x: 0, y: 0 }

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || e.pointerType === "touch") return
      stop()
      touched = true
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, pan: { ...s.pan } }
      dragging = false
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp }
      v = { x: 0, y: 0 }
    }
    const onMove = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return
      // Let go outside the frame: the press is over.
      if (e.buttons === 0) {
        press = null
        dragging = false
        delete frame.dataset.dragging
        return
      }
      const dx = e.clientX - press.x
      const dy = e.clientY - press.y
      if (!dragging) {
        if (!isDrag(dx, dy)) return
        dragging = true
        stop()
        frame.setPointerCapture(e.pointerId)
        frame.dataset.dragging = "true"
      }
      e.preventDefault()
      write({ x: press.pan.x + dx, y: press.pan.y + dy })
      const dt = Math.max(1, e.timeStamp - last.t)
      v = { x: ((e.clientX - last.x) / dt) * 16, y: ((e.clientY - last.y) / dt) * 16 }
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp }
    }
    const onCancel = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return
      press = null
      dragging = false
      delete frame.dataset.dragging
    }
    const onUp = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return
      press = null
      if (!dragging) return
      dragging = false
      swallowClick = true
      delete frame.dataset.dragging
      stop()
      // A pause before letting go means no throw.
      if (e.timeStamp - last.t > 80) v = { x: 0, y: 0 }
      let prev = performance.now()
      const coast = (now: number) => {
        const frames = Math.max(0, now - prev) / 16
        prev = now
        for (let i = 0; i < Math.max(1, Math.round(frames)); i++) v = { x: glide(v.x), y: glide(v.y) }
        write({ x: s.pan.x + v.x * frames, y: s.pan.y + v.y * frames })
        s.raf = v.x !== 0 || v.y !== 0 ? requestAnimationFrame(coast) : 0
      }
      if (v.x !== 0 || v.y !== 0) s.raf = requestAnimationFrame(coast)
    }
    const onClick = (e: MouseEvent) => {
      if (!swallowClick) return
      swallowClick = false
      e.preventDefault()
      e.stopPropagation()
    }
    // The click after a drag arrives straight after pointerup, or not at all.
    const onUpLate = () => setTimeout(() => (swallowClick = false), 0)

    // A sideways swipe pans the board; up and down stays the page's scroll.
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      stop()
      touched = true
      write({ x: s.pan.x - e.deltaX, y: s.pan.y })
    }

    // A tile reached by the keyboard is brought into view.
    const onFocus = (e: FocusEvent) => {
      // A mouse press focuses the button too; only the keyboard moves the board here.
      if (press) return
      const tile = (e.target as HTMLElement).closest<HTMLElement>("[data-tile]")
      if (!tile) return
      touched = true
      const f = frame.getBoundingClientRect()
      const t = tile.getBoundingClientRect()
      let { x, y } = s.pan
      const w = Math.min(t.width, f.width - 2 * FOCUS_MARGIN)
      if (t.left < f.left + FOCUS_MARGIN) x += f.left + FOCUS_MARGIN - t.left
      else if (t.left + w > f.right - FOCUS_MARGIN) x -= t.left + w - (f.right - FOCUS_MARGIN)
      if (t.top < f.top + FOCUS_MARGIN) y += f.top + FOCUS_MARGIN - t.top
      else if (t.top > f.bottom - FOCUS_MARGIN * 3) y -= t.top - (f.bottom - FOCUS_MARGIN * 3)
      if (x !== s.pan.x || y !== s.pan.y) glideTo(clampPan(x, y, s.frame, s.board))
    }

    frame.addEventListener("pointerdown", onDown)
    frame.addEventListener("pointermove", onMove)
    frame.addEventListener("pointerup", onUp)
    frame.addEventListener("pointerup", onUpLate)
    frame.addEventListener("pointercancel", onCancel)
    frame.addEventListener("click", onClick, true)
    frame.addEventListener("wheel", onWheel, { passive: false })
    frame.addEventListener("focusin", onFocus)
    return () => {
      ro.disconnect()
      stop()
      frame.removeEventListener("pointerdown", onDown)
      frame.removeEventListener("pointermove", onMove)
      frame.removeEventListener("pointerup", onUp)
      frame.removeEventListener("pointerup", onUpLate)
      frame.removeEventListener("pointercancel", onCancel)
      frame.removeEventListener("click", onClick, true)
      frame.removeEventListener("wheel", onWheel)
      frame.removeEventListener("focusin", onFocus)
    }
    // write/stop/glideTo only touch refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      ref={frameRef}
      data-gallery-board
      className="gallery-board-frame relative overflow-clip select-none"
      style={{ height: "min(78svh, 820px)" }}
    >
      <div ref={boardRef} data-board className="gallery-board absolute left-0 top-0 flex w-max items-start gap-16 px-28 py-24 will-change-transform">
        {columns.map((column, c) => (
          <div key={c} className="flex flex-col gap-16" style={{ width: column.width, marginTop: column.offset }}>
            {column.tiles.map((tile) => (
              <Tile key={tile.id} tile={tile} width={column.width} dim={active !== "All" && tile.category !== active} onOpen={onOpen} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function Tile({ tile, width, dim, onOpen }: { tile: BoardTile; width: number; dim: boolean; onOpen: (tile: BoardTile) => void }) {
  return (
    <button
      type="button"
      data-tile={tile.id}
      data-title={tile.title}
      onClick={() => onOpen(tile)}
      aria-label={`Open ${tile.title} preview`}
      className={clsx(
        "group block w-full cursor-pointer text-left transition-opacity duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-background",
        dim ? "opacity-20" : "opacity-100",
      )}
      draggable={false}
    >
      <div className="relative overflow-hidden bg-muted shadow-[var(--shadow-sm)]">
        {tile.kind === "picture" ? (
          <div className="relative aspect-[16/10]">
            <Image
              src={tile.image}
              alt=""
              fill
              draggable={false}
              sizes={`${width}px`}
              className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
            />
          </div>
        ) : (
          <div aria-hidden inert className={clsx("pointer-events-none", tile.ground)} style={{ padding: 24 * (width / tile.plate) }}>
            <div style={{ width: tile.plate - 48, zoom: width / tile.plate }}>{tile.node}</div>
          </div>
        )}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <span className="truncate text-sm font-semibold leading-5 text-foreground transition-colors duration-300 group-hover:text-accent">
          {tile.title}
        </span>
        <span className="shrink-0 text-xs text-muted-foreground">{tile.category}</span>
      </div>
    </button>
  )
}
