import Link from "next/link"
import { SectionSubgroup } from "@/components/shared/section-subgroup"
import { articleItems } from "@/lib/data"
import { InsightsList } from "./insights-list"

export default function InsightsSection() {
  const featured = articleItems.filter((a) => a.featured && !a.hidden).slice(0, 5)

  return (
    <SectionSubgroup variant="spacious">
      <section data-cursor-zone="thinking">
        <InsightsList items={featured} aside />

        <div className="mt-8 md:mt-10">
          <Link
            href="/articles"
            className="group inline-flex items-center gap-2 text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 rounded-sm"
          >
            Browse all essays
          </Link>
        </div>
      </section>
    </SectionSubgroup>
  )
}
