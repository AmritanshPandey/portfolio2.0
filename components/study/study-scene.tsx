import clsx from "clsx"
import type { ReactNode } from "react"
import { WorkFrame } from "@/components/sections/work/work-frame"
import { CinemaFade, CinemaGrow, CinemaScene } from "./cinema"

/**
 * A study chapter played as a pinned scene (components/study/cinema.tsx).
 * Same section, id and label as StudyChapter, so the place tracker, the
 * index and links to the chapter behave the same; the first .ledger is still
 * the ruled sheet with the chapter's reference. `stage` is what plays while
 * the chapter is pinned; `children` follow it in the flow of the page.
 */
export function StudyScene({
  id,
  index,
  label,
  ink = false,
  length,
  stage,
  children,
}: {
  id: string
  index: number
  label: string
  ink?: boolean
  /** Screens of scroll the scene plays over. */
  length: number
  stage: ReactNode
  children?: ReactNode
}) {
  return (
    <section
      id={id}
      data-chapter=""
      data-chapter-label={label}
      className={clsx("relative w-full scroll-mt-24 bg-background text-foreground", ink && "ink-band")}
    >
      <div className="ledger">
        <div aria-hidden className={ink ? "h-px" : "rule-hair"} />
        <p data-settle className="ledger-label pt-16 md:pt-20">
          {String(index).padStart(2, "0")} · {label}
        </p>
      </div>
      <CinemaScene length={length}>
        <div className="ledger w-full py-6">{stage}</div>
      </CinemaScene>
      {children && <div className="ledger space-y-16 pb-4 md:space-y-20">{children}</div>}
      <div aria-hidden className="h-16 md:h-20" />
    </section>
  )
}

/** A scene's chapter title, set large. */
export function SceneTitle({ children, size = "lg", className }: { children: ReactNode; size?: "lg" | "xl"; className?: string }) {
  return (
    <h2
      className={clsx(
        "text-balance font-[760] tracking-[-0.035em] text-foreground [font-variation-settings:'wdth'_104]",
        size === "xl"
          ? "max-w-[18ch] text-[clamp(2.5rem,6.2vw,6rem)] leading-[0.95]"
          : "max-w-[16ch] text-[clamp(2rem,4.4vw,4.25rem)] leading-[0.98]",
        className,
      )}
    >
      {children}
    </h2>
  )
}

/** A 16:10 frame never taller than a scene's stage leaves room for. */
const STAGE_FRAME = "aspect-[16/10] w-full max-w-[calc((100svh-var(--cinema-top)-var(--cinema-foot)-4rem)*1.6)]"

/**
 * The opening scene, right after the hero: the hero's frame comes back at its
 * size (the hero's right-hand columns) and grows to fill the screen, turning
 * from the study's frame into `picture`, the product itself.
 */
export function StudyOpening({
  slug,
  picture,
  label,
  surface = "bg-[#f6f6f4]",
  fit = "mx-auto w-[80%] origin-center scale-125",
}: {
  slug: string
  picture: ReactNode
  /** What the picture shows, for screen readers. */
  label: string
  /** The frame's ground behind the picture. */
  surface?: string
  /** How the picture sits in the frame. */
  fit?: string
}) {
  return (
    <CinemaScene length={0.75}>
      <div className="ledger w-full">
        <CinemaGrow from={0} to={0.75} start={0.42} origin="100% 50%" className={`${STAGE_FRAME} ml-auto`}>
          <div className="relative h-full w-full overflow-hidden rounded-[4px] ring-1 ring-inset ring-foreground/[0.08]">
            <CinemaFade from={0.15} to={0.5} className="absolute inset-0">
              <WorkFrame slug={slug} />
            </CinemaFade>
            <CinemaFade from={0.15} to={0.5} invert className={clsx("absolute inset-0 flex items-center", surface)}>
              <div className={fit} role="img" aria-label={label}>
                {picture}
              </div>
            </CinemaFade>
          </div>
        </CinemaGrow>
      </div>
    </CinemaScene>
  )
}

/** A scene's lede. */
export function SceneLede({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={clsx("max-w-[52ch] text-[17px] leading-[1.6] text-muted-foreground", className)}>{children}</p>
}
