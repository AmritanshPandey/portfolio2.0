import type { ReactNode } from "react"
import clsx from "clsx"

/**
 * Exploration specimens: small, code-drawn previews of each self-directed
 * project, built from content that already lives on the project's own page.
 *
 * Each one fills its frame and, when its card is hovered (desktop pointers;
 * Tailwind's hover variants apply only where hover exists), takes the one
 * step the project is about: PlanR moves the week on, the fintech system asks
 * a critical action to be confirmed. CSS only, transforms and colours, no
 * script; with reduced motion the step happens without the transition.
 * Neutrals carry the structure, the accent marks the one thing that matters.
 * Decorative only (aria-hidden): the card's text carries the meaning.
 */

/** The transition every hover step uses (none under reduced motion). */
const STEP = "motion-safe:duration-[var(--dur-3)] motion-safe:ease-[var(--ease-out)]"

function Frame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      aria-hidden
      className={clsx(
        // Ledger's 4px corner on the frame; the mockups inside keep their own.
        "@container relative w-full overflow-hidden rounded-[4px] bg-canvas-muted",
        "ring-1 ring-foreground/[0.06] dark:ring-white/[0.06]",
        className
      )}
    >
      {children}
    </div>
  )
}

/* ── PlanR: goal → week → today, one loop ────────────────────────────────── */

const LOOP = ["Capture the goal", "Break it into milestones", "Plan the week", "Track execution", "Review and adjust"]

// The lit stage, before and on hover.
const NOW = 2
const NEXT = 3

const TODAY = [
  { task: "Write final case intro", done: "always" },
  { task: "Review mobile layout", done: "next" },
  { task: "Log progress and blockers", done: "never" },
] as const

function Tick({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={clsx("size-[70%] text-white dark:text-neutral-950", className)}>
      <path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function PlanRSpecimen({ className }: { className?: string }) {
  return (
    <Frame className={clsx("aspect-[16/11]", className)}>
      <div className="absolute inset-0 grid grid-cols-[0.92fr_1.08fr] items-center gap-[4cqw] px-[5.5cqw] py-[5cqw]">
        {/* The loop the product is built around; the lit stage moves on. */}
        <ol className="flex flex-col gap-[3cqw]">
          {LOOP.map((stage, i) => (
            <li key={stage} className="flex items-center gap-[2.6cqw]">
              <span
                className={clsx(
                  "grid size-[5.4cqw] shrink-0 place-items-center rounded-full text-[2.6cqw] font-semibold tabular-nums motion-safe:transition-[background-color,color]",
                  STEP,
                  i === NOW && "bg-accent text-white group-hover:bg-foreground/[0.07] group-hover:text-foreground/55 dark:text-neutral-950",
                  i === NEXT && "bg-foreground/[0.07] text-foreground/55 group-hover:bg-accent group-hover:text-white dark:group-hover:text-neutral-950",
                  i !== NOW && i !== NEXT && "bg-foreground/[0.07] text-foreground/55"
                )}
              >
                {i < NOW ? <Tick className="text-foreground/55 dark:text-foreground/55" /> : i + 1}
              </span>
              <span
                className={clsx(
                  "truncate text-[3.2cqw] leading-tight motion-safe:transition-colors",
                  STEP,
                  i === NOW && "font-medium text-foreground group-hover:text-foreground/55",
                  i === NEXT && "text-foreground/55 group-hover:text-foreground",
                  i !== NOW && i !== NEXT && "text-foreground/55"
                )}
              >
                {stage}
              </span>
            </li>
          ))}
        </ol>

        {/* Today, as the live app shows it. */}
        <div className="rounded-[1.8cqw] bg-card p-[4.4cqw] shadow-[0_1.6cqw_4cqw_-1.8cqw_rgba(0,0,0,0.3)] ring-1 ring-foreground/[0.06]">
          <div className="flex items-baseline justify-between">
            <p className="text-[2.8cqw] font-medium text-foreground/55">Today</p>
            <p className="text-[2.6cqw] tabular-nums text-foreground/55">
              <span className="group-hover:hidden">1 of 3</span>
              <span className="hidden group-hover:inline">2 of 3</span>
            </p>
          </div>
          <p className="mt-[1cqw] text-[3.9cqw] font-semibold leading-tight text-foreground">Launch portfolio refresh</p>
          <div className="mt-[2.4cqw] h-[1.3cqw] overflow-hidden rounded-full bg-foreground/[0.08]">
            {/* 38% before, 64% on hover: one bar, scaled. */}
            <div
              className={clsx(
                "h-full w-[64%] origin-left scale-x-[0.594] rounded-full bg-accent motion-safe:transition-transform group-hover:scale-x-100",
                STEP
              )}
            />
          </div>
          <ul className="mt-[3cqw] space-y-[2.4cqw]">
            {TODAY.map((t) => (
              <li key={t.task} className="flex items-center gap-[1.8cqw]">
                <span
                  className={clsx(
                    "relative grid size-[4cqw] shrink-0 place-items-center rounded-[0.8cqw] motion-safe:transition-[background-color,box-shadow]",
                    STEP,
                    t.done === "always" && "bg-accent",
                    t.done === "next" && "ring-1 ring-inset ring-foreground/25 group-hover:bg-accent group-hover:ring-transparent",
                    t.done === "never" && "ring-1 ring-inset ring-foreground/25"
                  )}
                >
                  {t.done === "always" && <Tick />}
                  {t.done === "next" && (
                    <Tick className={clsx("opacity-0 group-hover:opacity-100 motion-safe:transition-opacity", STEP)} />
                  )}
                </span>
                <span
                  className={clsx(
                    "relative truncate text-[2.9cqw] motion-safe:transition-colors",
                    STEP,
                    t.done === "always" ? "text-foreground/50 line-through decoration-foreground/30" : "text-foreground/80",
                    t.done === "next" && "group-hover:text-foreground/50"
                  )}
                >
                  {t.task}
                  {/* Struck through as it is ticked: a line drawn across. */}
                  {t.done === "next" && (
                    <span
                      className={clsx(
                        "absolute inset-x-0 top-1/2 h-px origin-left scale-x-0 bg-foreground/30 group-hover:scale-x-100 motion-safe:transition-transform",
                        STEP
                      )}
                    />
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Frame>
  )
}

/* ── Fintech interface system: risk tiers + an AI recommendation ─────────── */

// The system's own four tiers. Weight rises with risk; only the dots carry
// hue, as a mockup of the product's palette (DESIGN.md colour-literal exception).
const TIERS = [
  { label: "Informational", rule: "Context only", dot: "bg-foreground/30" },
  { label: "Caution", rule: "Inline warning", dot: "bg-amber-400/80" },
  { label: "High-risk", rule: "Consequence statement", dot: "bg-orange-500/80" },
  { label: "Critical, irreversible", rule: "Confirm step required", dot: "bg-red-500/85" },
]

export function FintechSystemSpecimen({ className }: { className?: string }) {
  const critical = TIERS.length - 1
  return (
    <Frame className={clsx("aspect-[16/11]", className)}>
      <div className="absolute inset-0 flex flex-col justify-center gap-[2.8cqw] px-[5.5cqw] py-[5cqw]">
        <ul className="divide-y divide-foreground/[0.07] overflow-hidden rounded-[1.8cqw] bg-card ring-1 ring-foreground/[0.06]">
          {TIERS.map((t, i) => (
            <li
              key={t.label}
              className={clsx(
                "flex items-center gap-[2.4cqw] px-[3.6cqw] py-[2.6cqw]",
                // On hover the critical tier is the one in play.
                i === critical && clsx("motion-safe:transition-colors group-hover:bg-foreground/[0.05]", STEP)
              )}
            >
              <span className={clsx("size-[2.4cqw] shrink-0 rounded-full", t.dot)} />
              <span
                className={clsx(
                  "flex-1 truncate text-[3.3cqw] text-foreground",
                  i === critical ? "font-semibold" : "font-medium"
                )}
              >
                {t.label}
              </span>
              <span
                className={clsx(
                  "truncate text-[2.9cqw] text-foreground/55",
                  i === critical && clsx("motion-safe:transition-colors group-hover:text-foreground", STEP)
                )}
              >
                {t.rule}
              </span>
            </li>
          ))}
        </ul>

        {/* Summary first, confidence framed, override always available; on
            hover, moving the money takes the confirm step its tier requires. */}
        <div className="relative">
          <div
            className={clsx(
              "flex items-center gap-[2.4cqw] rounded-[1.8cqw] bg-card px-[3.6cqw] py-[2cqw] ring-1 ring-accent/30",
              "motion-safe:transition-[opacity,transform] group-hover:-translate-y-[1.2cqw] group-hover:opacity-0",
              STEP
            )}
          >
            <span className="rounded-[0.7cqw] bg-accent/[0.12] px-[1.6cqw] py-[0.6cqw] text-[2.6cqw] font-semibold text-accent">AI</span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[3.1cqw] text-foreground/85">Move ₹12,400 to savings</span>
              <span className="mt-[0.4cqw] block truncate text-[2.6cqw] text-foreground/55">72% confident</span>
            </span>
            <span className="shrink-0 text-[2.9cqw] font-medium text-foreground underline decoration-foreground/30 underline-offset-[0.6cqw]">
              Choose differently
            </span>
          </div>
          <div
            className={clsx(
              "absolute inset-0 flex items-center gap-[2.4cqw] rounded-[1.8cqw] bg-card px-[3.6cqw] ring-1 ring-foreground/15",
              "translate-y-[1.2cqw] opacity-0 motion-safe:transition-[opacity,transform] group-hover:translate-y-0 group-hover:opacity-100",
              STEP
            )}
          >
            <span className="size-[2.4cqw] shrink-0 rounded-full bg-red-500/85" />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[3.1cqw] font-medium text-foreground">Move ₹12,400 to savings?</span>
              <span className="mt-[0.4cqw] block truncate text-[2.6cqw] text-foreground/55">This can&apos;t be undone.</span>
            </span>
            <span className="shrink-0 rounded-[0.8cqw] bg-foreground px-[2.4cqw] py-[0.9cqw] text-[2.8cqw] font-semibold text-background">
              Confirm
            </span>
          </div>
        </div>
      </div>
    </Frame>
  )
}
