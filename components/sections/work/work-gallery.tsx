import Link from "next/link"
import { ViewTransition } from "react"
import { IconArrowUpRight } from "@tabler/icons-react"
import type { WorkItem } from "@/lib/types/content"
import { WorkFrame } from "./work-frame"
import { WorkDeckLive } from "./work-deck-live"

function slugOf(href: string) {
  return href.split("/").filter(Boolean).pop() ?? ""
}

/**
 * Selected work, as a deck: each study is a card that pins below the nav
 * while the next slides up over it, a little lower each time, so the edges
 * of the ones beneath show like a dealt hand. The stacking is CSS (sticky),
 * so it holds with no script, under reduced motion and on a still device;
 * on desktop the card being covered also eases back and dims
 * (work-deck-motion.tsx). Phones read the cards as a plain column.
 *
 * Each card is one link: the reference and role, the title, the outcome,
 * then the study's picture (WorkFrame), which keeps the shared
 * view-transition name so opening a study grows it into the study's hero.
 */
export function WorkGallery({ items }: { items: WorkItem[] }) {
  return (
    <div data-work-deck className="work-deck relative">
      {items.map((item, i) => {
        const slug = slugOf(item.href)
        const ref = String(i + 1).padStart(2, "0")

        return (
          <div key={item.href} className="contents">
            {/* Where this card sits before it pins: the motion layer reads it,
                since a pinned card's own box has moved. */}
            <div aria-hidden data-deck-mark className={i === 0 ? "h-0" : "h-0 mt-10 md:mt-[18svh]"} />
            <article
              data-deck-card
              style={{ top: `calc(var(--nav-h) + 1.5rem + ${i} * 1.25rem)` }}
              className="md:sticky"
            >
              <div data-deck-scale className="origin-top">
                <Link
                  href={item.href}
                  data-settle
                  data-cursor-card
                  data-cursor-label="View case"
                  style={{ ["--i" as string]: 0 }}
                  className="work-row work-card group relative block overflow-hidden rounded-[4px] bg-card ring-1 ring-foreground/[0.08]"
                >
                  <div className="grid grid-cols-1 gap-y-6 p-4 sm:p-6 md:grid-cols-12 md:gap-x-[var(--col-gap)] md:p-8">
                    <div data-deck-text className="flex min-w-0 flex-col md:col-span-4 md:justify-between md:py-1">
                      <div>
                        <p className="ledger-label flex items-baseline gap-3">
                          <span className="text-foreground transition-colors duration-300 group-hover:text-accent">{ref}</span>
                          <span className="truncate">{item.byline ?? item.role}</span>
                        </p>
                        <h3 className="mt-4 max-w-[18ch] text-balance font-[720] text-[clamp(1.75rem,2.9vw,2.75rem)] leading-[1.02] tracking-[-0.03em] text-foreground [font-variation-settings:'wdth'_104]">
                          {item.title}
                        </h3>
                        {item.metric && (
                          <p className="mt-4 max-w-[40ch] text-pretty text-[15px] leading-[1.55] text-muted-foreground tabular-nums md:text-base">
                            {item.metric}
                          </p>
                        )}
                      </div>
                      <p className="ledger-label mt-6 flex items-center gap-2 text-foreground md:mt-0">
                        Read the case
                        <IconArrowUpRight
                          size={16}
                          stroke={1.75}
                          aria-hidden
                          className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        />
                      </p>
                    </div>

                    <div data-deck-media className="min-w-0 md:col-span-8">
                      {/* Never taller than the screen leaves under the pinned stack. */}
                      <div className="md:ml-auto md:max-w-[calc((100svh-var(--nav-h)-12rem)*1.6)]">
                        <ViewTransition name={`case-${slug}`} share="case-morph">
                          <figure className="m-0">
                            <WorkFrame slug={slug} />
                          </figure>
                        </ViewTransition>
                      </div>
                    </div>
                  </div>
                  {/* Darkens a card as the next one covers it. */}
                  <div aria-hidden data-deck-shade className="pointer-events-none absolute inset-0 bg-black opacity-0" />
                </Link>
              </div>
            </article>
          </div>
        )
      })}
      <WorkDeckLive />
    </div>
  )
}
