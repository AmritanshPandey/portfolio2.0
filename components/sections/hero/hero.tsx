import { CTA } from "@/components/shared/section-cta"
import { EMAIL_HREF, RESUME_HREF } from "@/lib/contact"
import Image from "next/image"
import { Magnetic } from "@/components/shared/magnetic"
import { HeroField } from "./hero-field"
import { GlassPlate } from "./glass-plate"
import { TiltPane } from "./tilt-pane"
import { HeroPhone } from "./hero-phone"
import { HeroGather } from "./hero-gather"

// The glass pane's reach past its content: it pads by what it extends into
// the gutter, so the content keeps its place on the grid.
const PLATE = "-mx-3 -my-3 p-3 sm:-mx-6 sm:-my-6 sm:p-6"

/**
 * Ledger hero: one statement set across the whole sheet, then one pane of
 * glass holding the portrait, the intro and its two actions. The headline rule draws
 * and the lines land on load (pure CSS, transform-only, so the text is
 * legible even if the animation never runs).
 */
export default function Hero() {
  return (
    <section
      id="hero"
      className="relative isolate bg-background text-foreground"
      // Clear of the fixed nav, then a short breath before the meta line.
      style={{ paddingTop: "calc(var(--nav-h) + clamp(24px, 3.5vw, 56px))" }}
    >
      <div className="ledger">
        {/* Meta line: availability is also the way in. */}
        <div data-hero-fade className="flex items-baseline justify-between gap-6 pb-4">
          <a
            href={EMAIL_HREF}
            aria-label="Open to conversations. Email Amritansh"
            className="ledger-label group/avail inline-flex items-center gap-2 text-foreground"
          >
            <span aria-hidden className="h-[7px] w-[7px] bg-accent" />
            <span className="underline decoration-foreground/30 underline-offset-[0.3em] transition-[text-decoration-color] duration-200 group-hover/avail:decoration-accent">
              Open to conversations
            </span>
          </a>
        </div>

        <div aria-hidden data-hero-rule className="rule-ink" />

        {/* Everything under the rule sits on one sheet of dots, which runs
            on past the portrait and intro and fades out into the next section. */}
        <div className="relative pb-[clamp(56px,7vw,112px)] pt-6 md:pt-10">
          <HeroField />
          <HeroGather />

          {/* On a desktop the statement and the card share the left eight
              columns and the phone stands beside both, top to foot; below
              that they stack and the phone isn't shown. */}
          <div className="lg:grid lg:grid-cols-12 lg:gap-x-[var(--col-gap)]">
          <div className="lg:col-span-8">
          <h1 className="hero-statement">
            <span data-hero-line="1" className="block">Product design for</span>
            <span data-hero-line="2" className="block whitespace-nowrap">complex systems</span>
            <span data-hero-line="3" className="block">
              people can trust<span className="text-accent">.</span>
            </span>
          </h1>

          <div className="@container ledger-grid mt-14 gap-y-12 md:mt-24 lg:mt-16">
            {/* One pane of glass for the portrait, the intro and the two
                actions, so the dot grid frosts under all of it. It leans
                toward the pointer, ripples where it's clicked, and the
                buttons lean in too. The pane reaches into the gutter by as
                much as it pads, and its inner grid is the page's, so nothing
                on it moves off the columns. The tilt sits inside the fading
                wrapper: the landing animation holds a transform of its own. */}
            <div data-hero-fade className="col-span-12">
              <TiltPane>
                <GlassPlate className={PLATE}>
                  {/* From a tablet up the plate is as tall as its content:
                      the photo stands exactly as tall as the intro and its
                      actions beside it (it fills their row and crops), and its
                      caption takes the row below. Phones stack, as before. */}
                  <div className="ledger-grid gap-y-6 sm:gap-y-3">
                    <figure className="col-span-12 grid grid-cols-[42%_minmax(0,1fr)] items-start gap-x-4 sm:col-span-3 sm:col-start-1 sm:row-span-2 sm:row-start-1 sm:grid-cols-1 sm:grid-rows-subgrid sm:items-stretch lg:col-span-4">
                      <div className="relative aspect-[4/5] w-full max-w-[320px] overflow-hidden rounded-[12px] bg-surface-2 sm:aspect-auto sm:min-h-40 sm:max-w-none">
                        {/* Drifts a few px against the tilt (TiltPane), so
                            the photo seems to float under the glass. */}
                        <div data-tilt-drift className="absolute inset-0 scale-[1.04]">
                          <Image
                            src="/assets/images/pic.webp"
                            alt="Amritansh Pandey"
                            fill
                            preload
                            fetchPriority="high"
                            sizes="(max-width: 639px) 42vw, (max-width: 1023px) 24vw, 20vw"
                            className="object-cover sm:object-[50%_30%]"
                          />
                        </div>
                      </div>
                      {/* May run past the photo's column into the empty space
                          beside it, so the role stays on one line. */}
                      <figcaption className="max-w-[320px] space-y-1 sm:w-max sm:max-w-none">
                        <p className="text-[15px] font-semibold tracking-[-0.01em]">Amritansh Pandey</p>
                        <p className="ledger-label flex flex-col gap-y-0.5">
                          <span className="text-[11px] sm:whitespace-nowrap sm:text-xs">Fintech · Systems Builder</span>
                          <span aria-hidden>usually mid-demo</span>
                        </p>
                      </figcaption>
                    </figure>

                    {/* The intro hangs from the top; the actions sit level
                        with the photo's foot. */}
                    <div className="col-span-12 flex flex-col justify-between sm:col-span-9 sm:col-start-4 sm:row-start-1 sm:pl-[var(--col-gap)] lg:col-span-8 lg:col-start-5">
                      <p className="text-[clamp(1.125rem,2.5vw,2.375rem)] leading-[1.26] tracking-[-0.02em] text-muted-foreground text-pretty">
                        <span className="font-semibold text-foreground">Senior UX Designer at Mastercard.</span>{" "}
                        I design scalable product systems for fintech and enterprise
                        teams, by making better decisions under real constraints.
                      </p>

                      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                        <Magnetic className="w-full sm:w-auto">
                          <CTA label="View selected work" href="#work" />
                        </Magnetic>
                        <Magnetic className="w-full sm:w-auto">
                          <CTA label="View resume" href={RESUME_HREF} newTab variant="secondary" />
                        </Magnetic>
                      </div>
                    </div>
                  </div>
                </GlassPlate>
              </TiltPane>
            </div>
          </div>
          </div>

            {/* The phone stands beside the statement and the card on a
                desktop, filling their height: it loads once the page has
                settled, rises into place and swivels toward the pointer. */}
            <div className="hidden lg:col-span-4 lg:block">
              <HeroPhone />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
