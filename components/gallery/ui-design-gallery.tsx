"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import {
  IconDeviceDesktop,
  IconDeviceMobile,
  IconLayoutDashboard,
  IconMaximize,
  IconX,
} from "@tabler/icons-react"
import clsx from "clsx"
import { BrowserFrame } from "@/components/case-study/browser-frame"
import { IphoneFrame } from "@/components/shared/iphone-frame"
import { GalleryAscii } from "./gallery-ascii"
import { BOARD_COLUMNS, type BoardTile, type CodedTile } from "./board-tiles"
import { GalleryBoard, type GalleryBoardHandle } from "./gallery-board"
import { CATEGORIES, SHOTS, type Shot, type ShotCategory } from "./shots"

const BOARD_TILES = BOARD_COLUMNS.flatMap((c) => c.tiles)

/** What the preview shows: a real picture, or one of the studies' coded screens. */
type Opened = Shot | CodedTile
const isCoded = (o: Opened): o is CodedTile => "kind" in o && o.kind === "coded"


function FormatIcon({ format }: { format: Shot["format"] }) {
  if (format === "Mobile") {
    return <IconDeviceMobile size={13} strokeWidth={1.8} aria-hidden="true" />
  }

  if (format === "System") {
    return <IconLayoutDashboard size={13} strokeWidth={1.8} aria-hidden="true" />
  }

  return <IconDeviceDesktop size={13} strokeWidth={1.8} aria-hidden="true" />
}

/**
 * The preview stage frames each shot by what it is: mobile work sits in a
 * device, desktop work in browser chrome, and systems stay unframed so
 * dense boards get the full canvas.
 */
function CodedPreview({ tile }: { tile: CodedTile }) {
  return (
    <div className="relative flex min-h-[52vh] items-center justify-center overflow-auto bg-black p-4 sm:p-8 lg:min-h-[78vh]">
      <div className={clsx("w-full p-6", tile.ground)} style={{ maxWidth: tile.plate }}>
        <div role="img" aria-label={tile.description}>
          <div inert>{tile.node}</div>
        </div>
      </div>
    </div>
  )
}

function ShotPreview({ shot }: { shot: Shot }) {
  if (shot.format === "Mobile") {
    return (
      <div className="relative flex min-h-[52vh] items-center justify-center bg-black py-8 lg:min-h-[78vh]">
        <IphoneFrame
          src={shot.image}
          alt={shot.title}
          priority
          className="h-[44vh] w-auto lg:h-[68vh]"
        />
      </div>
    )
  }

  if (shot.format === "Desktop") {
    return (
      <div className="relative flex min-h-[52vh] items-center justify-center bg-black p-4 sm:p-8 lg:min-h-[78vh]">
        <BrowserFrame url={shot.title} className="w-full max-w-4xl">
          <Image
            src={shot.image}
            alt={shot.title}
            width={1800}
            height={1125}
            priority
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="h-auto w-full"
          />
        </BrowserFrame>
      </div>
    )
  }

  return (
    <div className="relative min-h-[52vh] bg-black lg:min-h-[78vh]">
      <Image
        src={shot.image}
        alt={shot.title}
        fill
        priority
        sizes="(min-width: 1024px) 70vw, 100vw"
        className="object-contain"
      />
    </div>
  )
}

function ShotCard({
  shot,
  priority,
  onOpen,
}: {
  shot: Shot
  priority?: boolean
  onOpen: (shot: Shot) => void
}) {
  return (
    <article className="group">
      <button
        type="button"
        onClick={() => onOpen(shot)}
        className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-background"
        aria-label={`Open ${shot.title} preview`}
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted shadow-[var(--shadow-sm)]">
          <Image
            src={shot.image}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 100vw"
            className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045]"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/78 via-black/16 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

          <div className="absolute left-3 top-3 flex items-center gap-1.5 font-mono text-[11px] text-white/86 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <FormatIcon format={shot.format} />
            {shot.format}
          </div>

          <div className="absolute right-3 top-3 flex gap-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-neutral-950 shadow-[0_8px_22px_rgba(0,0,0,0.24)]">
              <IconMaximize size={15} strokeWidth={2} aria-hidden="true" />
            </span>
          </div>

          <div className="absolute inset-x-0 bottom-0 translate-y-2 p-4 opacity-0 transition-[transform,opacity,color,background-color,border-color,box-shadow] duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <h2 className="text-base font-semibold leading-tight text-white">{shot.title}</h2>
            <p className="mt-1 line-clamp-2 max-w-[32ch] text-xs leading-5 text-white/72">
              {shot.description}
            </p>
            <p className="mt-3 font-mono text-[11px] text-white/70">{shot.tags.join(" · ")}</p>
          </div>
        </div>
      </button>

      <div className="mt-3 flex items-center justify-between gap-3 px-1">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold leading-5 text-foreground">{shot.title}</h3>
          <p className="text-xs text-muted-foreground">
            {shot.category} / {shot.year}
          </p>
        </div>

        <p className="shrink-0 text-xs font-medium text-muted-foreground">{shot.format}</p>
      </div>
    </article>
  )
}

export function UiDesignGallery() {
  const [activeCategory, setActiveCategory] = useState<ShotCategory>("All")
  const [selectedShot, setSelectedShot] = useState<Opened | null>(null)

  const filteredShots = useMemo(() => {
    if (activeCategory === "All") return SHOTS
    return SHOTS.filter((shot) => shot.category === activeCategory)
  }, [activeCategory])
  const featuredShot = SHOTS.find((shot) => shot.featured) ?? SHOTS[0]
  const boardCount = activeCategory === "All" ? BOARD_TILES.length : BOARD_TILES.filter((t) => t.category === activeCategory).length
  const boardRef = useRef<GalleryBoardHandle>(null)
  const openTile = (tile: BoardTile) => setSelectedShot(tile.kind === "coded" ? tile : (SHOTS.find((s) => s.title === tile.title) ?? null))

  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const isOpen = selectedShot !== null

  // While the preview is open, the page behind it is inert (no focus, no
  // screen reader), focus starts on Close, and closing hands focus back to
  // whatever opened it.
  useEffect(() => {
    if (!isOpen) return
    const opener = document.activeElement as HTMLElement | null
    const dialog = dialogRef.current
    const behind = [...document.body.children].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== dialog && !el.inert,
    )
    behind.forEach((el) => (el.inert = true))
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      behind.forEach((el) => (el.inert = false))
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [isOpen])

  useEffect(() => {
    if (!selectedShot) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedShot(null)
    }

    document.addEventListener("keydown", onKeyDown)
    const previousBodyOverflow = document.body.style.overflow
    const previousRootOverflow = document.documentElement.style.overflow
    document.body.style.overflow = "hidden"
    document.documentElement.style.overflow = "hidden"

    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousRootOverflow
    }
  }, [selectedShot])

  return (
    <div className="bg-background text-foreground">
      <section className="relative isolate overflow-hidden bg-background" style={{ paddingTop: "calc(var(--nav-h) + clamp(40px, 6vw, 104px))" }}>
        <div className="ledger pb-10 md:pb-14">
          <div aria-hidden data-hero-rule className="rule-ink" />
          {/* Everything under the rule sits on the ASCII field. */}
          <div className="relative pt-6 md:pt-10">
            <GalleryAscii />
            <div className="ledger-grid gap-y-10 lg:items-end">
              <div className="col-span-12 lg:col-span-6">
                <h1 data-hero-line="1" className="type-hero-internal max-w-[12ch] text-foreground">
                  Browse the interface board.
                </h1>
                <p data-hero-fade className="mt-6 max-w-[44ch] text-[clamp(1.0625rem,1.3vw,1.25rem)] leading-[1.5] text-muted-foreground">
                  A visual-first collection of app screens, systems, commerce flows, and mobile concepts.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedShot(featuredShot)}
                data-hero-card
                className="group relative col-span-12 block overflow-hidden bg-card md:aspect-[4/3] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-background lg:col-span-6"
                aria-label={`Open featured design: ${featuredShot.title}`}
              >
                {/* On a phone the words sit under the picture; from md they sit over it. */}
                <div className="relative aspect-[4/3] overflow-hidden md:absolute md:inset-0 md:aspect-auto">
                  <Image
                    src={featuredShot.image}
                    alt=""
                    fill
                    priority
                    sizes="(min-width: 1024px) 44vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
                  />
                </div>
                <div className="absolute inset-0 hidden bg-gradient-to-t from-black/82 via-black/22 to-transparent md:block" />
                <div className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white text-neutral-950 shadow-[0_10px_26px_rgba(0,0,0,0.28)]">
                  <IconMaximize size={16} strokeWidth={2} aria-hidden="true" />
                </div>
                <div className="relative p-5 md:absolute md:inset-x-0 md:bottom-0 md:p-6">
                  <p className="mb-2 font-mono text-[11px] text-muted-foreground md:text-white/70">
                    {featuredShot.category} / {featuredShot.year}
                  </p>
                  <h2 className="max-w-xl text-2xl font-semibold leading-tight text-foreground md:text-3xl md:text-white">
                    {featuredShot.title}
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground md:text-white/70">
                    {featuredShot.description}
                  </p>
                  <p className="mt-4 font-mono text-[11px] text-muted-foreground md:text-white/70">{featuredShot.tags.join(" · ")}</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="ledger py-8 md:py-10">
        <div className="mb-8 flex flex-col gap-4 border-t border-border pt-5 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-x-6 gap-y-3" aria-label="Shot filters">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={clsx(
                  "ledger-label relative pb-1 pointer-coarse:min-h-6 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  activeCategory === category ? "text-foreground" : "hover:text-foreground"
                )}
              >
                {category}
                <span
                  aria-hidden
                  className={clsx(
                    "absolute inset-x-0 -bottom-px h-[2px] origin-left bg-accent transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    activeCategory === category ? "scale-x-100" : "scale-x-0"
                  )}
                />
              </button>
            ))}
          </div>

          <p className="gallery-grid-only text-sm font-medium text-muted-foreground">
            {filteredShots.length} {filteredShots.length === 1 ? "shot" : "shots"}
          </p>
          <div className="gallery-board-only">
            <div className="flex items-center gap-6">
              <p className="text-sm font-medium text-muted-foreground">
                {boardCount} {boardCount === 1 ? "shot" : "shots"}
              </p>
              <button
                type="button"
                onClick={() => boardRef.current?.reset()}
                className="ledger-label underline-offset-4 transition-colors duration-300 hover:text-accent hover:underline"
              >
                Reset view
              </button>
            </div>
          </div>
        </div>

        <div data-gallery-grid className="gallery-grid-only grid gap-x-6 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
          {filteredShots.map((shot) => (
            <ShotCard
              key={shot.title}
              shot={shot}
              onOpen={setSelectedShot}
            />
          ))}
        </div>
      </section>

      <div className="gallery-board-only pb-16 md:pb-24">
        <GalleryBoard ref={boardRef} columns={BOARD_COLUMNS} active={activeCategory} onOpen={openTile} />
      </div>

      {selectedShot && typeof document !== "undefined" ? createPortal(
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-preview-title"
          className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-5"
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/78 backdrop-blur-md"
            aria-label="Close preview"
            onClick={() => setSelectedShot(null)}
          />

          <div className="relative grid max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-3xl border border-white/10 bg-neutral-950 shadow-[0_32px_120px_rgba(0,0,0,0.72)] lg:grid-cols-[minmax(0,1fr)_320px]">
            {isCoded(selectedShot) ? <CodedPreview tile={selectedShot} /> : <ShotPreview shot={selectedShot} />}

            <aside className="border-t border-white/10 bg-neutral-950 p-5 text-white lg:border-l lg:border-t-0 lg:p-6">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <p className="mb-2 font-mono text-[11px] text-white/60">
                    {selectedShot.category} / {isCoded(selectedShot) ? selectedShot.study : selectedShot.year}
                  </p>
                  <h2 id="gallery-preview-title" className="text-xl font-semibold leading-tight">
                    {selectedShot.title}
                  </h2>
                </div>

                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setSelectedShot(null)}
                  aria-label="Close preview"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/12 bg-white/8 text-white transition hover:bg-white/14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <IconX size={18} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              <p className="text-sm leading-6 text-white/68">{selectedShot.description}</p>

              {isCoded(selectedShot) ? (
                selectedShot.studyHref && (
                <Link
                  href={selectedShot.studyHref}
                  className="mt-5 inline-flex min-h-6 items-center text-sm font-semibold text-white underline underline-offset-4 transition-colors duration-300 hover:text-accent"
                >
                  Open the study
                </Link>
                )
              ) : (
                <p className="mt-5 font-mono text-[11px] text-white/70">{selectedShot.tags.join(" · ")}</p>
              )}

              <div className="mt-7 overflow-hidden rounded-2xl border border-white/10 p-4">
                <p className="mb-1 text-xs text-white/45">Format</p>
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                  <FormatIcon format={selectedShot.format} />
                  {selectedShot.format}
                </p>
              </div>
            </aside>
          </div>
        </div>,
        document.body,
      ) : null}
    </div>
  )
}
