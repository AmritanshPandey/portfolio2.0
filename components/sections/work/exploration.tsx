import Link from "next/link"
import type { ReactNode } from "react"
import { IconArrowUpRight } from "@tabler/icons-react"

import { explorationItems, systemItems } from "@/lib/data"
import { FintechSystemSpecimen, PlanRSpecimen } from "./exploration-specimens"

/**
 * Explorations: two self-directed projects as a pair of cards, one tier below
 * the Selected Work deck and in the same family (a card on the sheet, its
 * picture first). Each card is a drawn specimen of the project, which comes
 * alive on hover, then its reference, title and one line on what it showed.
 * The detail lives on the project's own page. Hovering one card lets the
 * other recede (.work-index / .work-row in globals.css).
 */

type Card = {
  href: string
  status: string
  title: string
  line: string
  specimen: ReactNode
}

export default function ExplorationsSection() {
  const planr = explorationItems[0]
  const system = systemItems[0]

  const cards: Card[] = [
    {
      href: planr.href,
      status: planr.status ?? "Exploration",
      title: planr.title,
      line: planr.learned ?? planr.description,
      specimen: <PlanRSpecimen />,
    },
    {
      href: system.href,
      status: system.category,
      title: system.title,
      // Its scope, as the system's own page counts it (the last stat, light
      // and dark modes, is true of the whole site).
      line: system.stats?.length
        ? system.stats
            .slice(0, 3)
            .map((s) => `${s.value} ${s.label}`)
            .join(" · ")
        : system.description,
      specimen: <FintechSystemSpecimen />,
    },
  ]

  return (
    <div data-cursor-zone="exploration" className="work-index grid gap-4 sm:gap-6 md:grid-cols-2 md:gap-[var(--col-gap)]">
      {cards.map((card, i) => (
        <Link
          key={card.href}
          href={card.href}
          data-settle
          data-cursor-card
          data-cursor-label="Open"
          style={{ ["--i" as string]: i }}
          className="work-row group relative flex flex-col overflow-hidden rounded-[4px] bg-card p-3 ring-1 ring-foreground/[0.08] sm:p-4"
        >
          <div>{card.specimen}</div>

          <div className="flex flex-1 flex-col px-1 pb-2 pt-6 sm:px-2 sm:pt-7">
            <div className="flex items-baseline justify-between gap-4">
              <p className="ledger-label flex items-baseline gap-4">
                <span className="text-foreground transition-colors duration-300 group-hover:text-accent">
                  E{i + 1}
                </span>
                {card.status === "Live" ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden className="size-1.5 bg-accent" />
                    <span className="text-accent">Live product</span>
                  </span>
                ) : (
                  <span>{card.status}</span>
                )}
              </p>
              <IconArrowUpRight
                size={20}
                stroke={1.75}
                aria-hidden
                className="shrink-0 text-foreground transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </div>

            <h3 className="mt-3 max-w-[22ch] text-balance font-[720] text-[clamp(1.5rem,2.2vw,2.25rem)] leading-[1.04] tracking-[-0.03em] text-foreground [font-variation-settings:'wdth'_104]">
              {card.title}
            </h3>

            <p className="mt-auto max-w-[46ch] pt-4 text-pretty text-[15px] leading-[1.55] text-muted-foreground md:text-base">
              {card.line}
            </p>
          </div>
        </Link>
      ))}
    </div>
  )
}
