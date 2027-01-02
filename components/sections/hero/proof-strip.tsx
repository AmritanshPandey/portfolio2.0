import Link from "next/link"
import { proofItems, proofPlaces } from "@/lib/data/proof"
import { workItems } from "@/lib/data/work"

/**
 * The proof strip: straight after the hero, four outcomes set large, each
 * from one case study and leading to it, then where the work was done. It
 * reads as a line of the ledger: hairline-ruled cells, tabular figures, mono
 * references. Facts live in lib/data/proof.ts.
 */
export function ProofStrip() {
  const items = proofItems.map((p) => {
    const study = workItems.find((w) => w.href === `/work/${p.slug}`)!
    return { ...p, href: study.href, study: study.title.split(":")[0] }
  })

  return (
    <section id="proof" aria-label="Outcomes" className="relative bg-background text-foreground">
      <div className="ledger">
        <ul className="ledger-grid gap-y-10">
          {items.map((p) => (
            <li key={p.slug} className="col-span-12 md:col-span-4">
              {/* No prefetch while merely on screen (phones would fetch three
                  studies on load); a hover still prefetches. */}
              <Link href={p.href} prefetch={false} className="proof-cell group block border-t border-border pt-4 md:pt-5">
                <span className="proof-figure block">{p.figure}</span>
                <span className="mt-3 block max-w-[30ch] text-[0.9375rem] leading-[1.45] text-foreground text-pretty">
                  {p.label}
                </span>
                <span className="ledger-label mt-3 block underline decoration-transparent underline-offset-[0.3em] transition-[text-decoration-color,color] duration-200 group-hover:text-accent group-hover:decoration-current">
                  {p.study}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="ledger-label mt-10 md:mt-12">
          Shipped at {proofPlaces.slice(0, -1).join(", ")} and {proofPlaces.at(-1)}
        </p>
      </div>
    </section>
  )
}
