import { CsHeroShell } from "@/components/case-study/cs-hero-shell"
import { BankScreen, CsBrandSkinCompare, type BrandSkin } from "@/components/case-study/cs-brand-skin-compare"
import { CsProvenance } from "@/components/case-study/cs-provenance"
import { CsSummary } from "@/components/case-study/cs-summary"
import { WorkFrame } from "@/components/sections/work/work-frame"
import { CinemaCount, CinemaFade, CinemaGrow, CinemaReel, CinemaRise, CinemaScene, CinemaSteps } from "@/components/study/cinema"
import { StudyChapter, StudyFigure } from "@/components/study/study-chapter"
import { SceneLede, SceneTitle, StudyScene } from "@/components/study/study-scene"
import {
  StudyBars,
  StudyCalls,
  StudyFanout,
  StudyFigures,
  StudyLayers,
  StudyOptions,
  StudyReflection,
} from "@/components/study/study-blocks"
import { partnerBankBanks, partnerBankLayers } from "@/lib/data/partnerbank"

// Anonymised prospects: mockup palettes (DESIGN.md §2).
const BRAND_SKINS: BrandSkin[] = [
  { id: "north",    bank: "North Bank",     primary: "#E11D48", deep: "#9F1239", radius: "12px", fontLabel: "Onest",       fontStack: "var(--ff-sans), ui-sans-serif, system-ui, sans-serif" },
  { id: "heritage", bank: "Heritage Trust", primary: "#8A6420", deep: "#6E4E12", radius: "4px",  fontLabel: "Serif",       fontStack: "\"Iowan Old Style\", Georgia, \"Times New Roman\", serif" },
  { id: "verde",    bank: "Verde Bank",     primary: "#25785C", deep: "#1C5A45", radius: "18px", fontLabel: "System sans", fontStack: "ui-sans-serif, system-ui, -apple-system, sans-serif" },
]

const BANKS = partnerBankBanks.map((b) => ({ name: b.name.split(" ")[0], color: b.to }))

/** A 16:10 frame never taller than a scene's stage leaves room for. */
const STAGE_FRAME = "aspect-[16/10] w-full max-w-[calc((100svh-var(--cinema-top)-var(--cinema-foot)-4rem)*1.6)]"

/**
 * PartnerBank, staged as scenes (docs/superpowers/specs/2026-11-29-study-cinema-design.md):
 * pinned picture moments for the work, editorial type for the story between.
 */
export default function Page() {
  return (
    <div className="min-h-screen">
      <CsHeroShell
        transitionName="case-white-label-rfp"
        breadcrumb={{ kind: "Case Study", category: "Enterprise Systems", client: "Mastercard · PartnerBank" }}
        keywords={["Enterprise Systems", "RFP Enablement", "Design Lead"]}
        title={
          <>
            Modular Systems for <em className="not-italic text-accent">Enterprise</em> RFP Velocity.
          </>
        }
        lede={
          <>
            Decoupled core UX from brand across PartnerBank, Mastercard&apos;s white-label banking platform,
            so a <strong>rigid template</strong> became a <strong>configurable system</strong> for RFP demos.
          </>
        }
        meta={{
          role: "Design Lead",
          organisation: "Mastercard · PartnerBank",
          timeline: "2023 – 2024",
          team: "Product · Eng · Sales",
          scope: "White-label RFP System",
        }}
        readTime="3 min read"
        aside={<WorkFrame slug="white-label-rfp" />}
      >
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <CsProvenance kind="shipped" label="In production, live RFP cycles" />
          <CsProvenance kind="anonymised" label="Bank brands anonymised" />
        </div>
      </CsHeroShell>

      {/* Opening: the hero's frame comes back at its size and grows to fill
          the screen, turning from the placeholder into the product. */}
      <CinemaScene length={0.75}>
        <div className="ledger w-full">
          <CinemaGrow from={0} to={0.75} start={0.42} origin="100% 50%" className={`${STAGE_FRAME} ml-auto`}>
            <div className="relative h-full w-full overflow-hidden rounded-[4px] ring-1 ring-inset ring-foreground/[0.08]">
              <CinemaFade from={0.15} to={0.5} className="absolute inset-0">
                <WorkFrame slug="white-label-rfp" />
              </CinemaFade>
              <CinemaFade from={0.15} to={0.5} invert className="absolute inset-0 flex items-center bg-[#f6f6f4]">
                <div className="mx-auto w-[80%] origin-center scale-125" role="img" aria-label="The PartnerBank demo, in the North Bank skin">
                  <BankScreen skin={BRAND_SKINS[0]} inset={false} />
                </div>
              </CinemaFade>
            </div>
          </CinemaGrow>
        </div>
      </CinemaScene>

      <div className="ledger ledger-offset pb-8 pt-16">
        <CsSummary
          problem="Demos decide enterprise RFPs, but every new bank needed manual design work, so effort grew with every deal."
          role="Led the design side: decoupled core UX from brand, standardised the component library, and introduced token theming so a re-skin became a configuration pass."
          outcome="A four-layer configurable architecture that made prospect re-skins a config swap, and cut a per-deal demo from about 10 days to about 3."
        />
      </div>

      <StudyScene
        id="problem"
        index={1}
        label="Problem"
        length={0.75}
        stage={
          <div className="ledger-grid items-center gap-y-10">
            <div className="col-span-12 min-w-0 md:col-span-5">
              <CinemaRise from={0.05} to={0.35}>
                <SceneTitle>A system built for consistency, not customization.</SceneTitle>
              </CinemaRise>
              <CinemaRise from={0.25} to={0.55} y={28}>
                <SceneLede className="mt-6">
                  PartnerBank demos decide enterprise RFPs with major banks, but the platform was built to look the same
                  everywhere. Each bank wanted its own look, so every deal meant hand edits, and design effort grew one for
                  one with deal volume.
                </SceneLede>
              </CinemaRise>
            </div>
            <CinemaGrow from={0} to={0.5} start={0.86} origin="50% 50%" className="col-span-12 min-w-0 md:col-span-7">
              <StudyFigure caption="Before: one template, copied and edited by hand for every bank." className="[&_svg]:max-h-[52svh]">
                <StudyFanout tone="before" source="Static UI" sourceNote="Single template" targets={BANKS} targetNote="manual edits" />
              </StudyFigure>
            </CinemaGrow>
          </div>
        }
      />

      <StudyScene
        id="the-call"
        index={2}
        label="The call"
        ink
        length={1}
        stage={
          <div className="ledger-grid items-center gap-y-10">
            <div className="col-span-12 min-w-0 md:col-span-5">
              <CinemaRise from={0} to={0.3}>
                <SceneTitle>Brand became a layer above the components.</SceneTitle>
              </CinemaRise>
              <CinemaRise from={0.2} to={0.45} y={28}>
                <SceneLede className="mt-6">
                  Keeping the template simple didn&apos;t remove the cost. It moved it into manual work on every RFP, at the
                  worst moment in the deal. So I separated brand from architecture: four layers, each with one job, so brand
                  changes never touch UX logic.
                </SceneLede>
              </CinemaRise>
            </div>
            <CinemaSteps from={0.15} to={0.85} reverse className="col-span-12 min-w-0 md:col-span-7">
              <StudyFigure caption="The four layers, built from the base. The brand token layer is the one the system turns on.">
                <StudyLayers
                  layers={partnerBankLayers.map((l) => ({ ref: l.num, title: l.title, body: l.body, key: l.isCore }))}
                />
              </StudyFigure>
            </CinemaSteps>
          </div>
        }
      >
        <StudyOptions
          question="Stay simple, or get fast?"
          options={[
            {
              title: "Preserve rigidity for system simplicity",
              verdict: "The cost didn't disappear. It moved into manual work on every RFP, at the worst moment in the deal.",
            },
            {
              title: "Introduce modular customization",
              verdict: "Brand-layer customisation didn't weaken the system once it was modular, and demos got faster.",
              chosen: true,
            },
          ]}
        />
        <StudyFigure width="column" caption="After: every bank inherits the system.">
          <StudyFanout tone="after" source="Tokens + Components" sourceNote="Config engine" targets={BANKS} targetNote="config swap" />
        </StudyFigure>
      </StudyScene>

      <StudyScene
        id="the-work"
        index={3}
        label="The work"
        length={1.25}
        stage={
          <div className="flex flex-col gap-8">
            <CinemaRise from={0} to={0.15} className="ledger-grid items-end gap-y-3">
              <SceneTitle className="col-span-12 md:col-span-7">Same component. Three brand skins.</SceneTitle>
              <SceneLede className="col-span-12 md:col-span-4 md:col-start-9">
                One banking screen, three token sets. Colour, radius and type change; structure doesn&apos;t.
              </SceneLede>
            </CinemaRise>
            <div className="-mx-[var(--gutter)] md:mx-0 md:[margin-inline:calc((100%-100vw)/2)]">
              <CinemaReel
                label="The same banking screen in three brand skins"
                items={BRAND_SKINS.map((s) => ({
                  key: s.id,
                  label: `The banking screen in the ${s.bank} skin`,
                  node: (
                    <div className="overflow-hidden rounded-[4px] ring-1 ring-foreground/[0.08]">
                      <BankScreen skin={s} inset={false} />
                    </div>
                  ),
                }))}
              />
            </div>
          </div>
        }
      >
        <StudyFigure caption="Drag the divider to compare. A coded recreation of the configured demo. Bank brands are anonymised; real prospect demos are confidential.">
          <CsBrandSkinCompare base={BRAND_SKINS[0]} alternates={BRAND_SKINS.slice(1)} />
        </StudyFigure>
      </StudyScene>

      <StudyChapter
        id="decisions"
        index={4}
        label="Decisions"
        title="Three calls that made the system configurable."
      >
        <StudyCalls
          calls={[
            {
              title: "Banking screens as swappable parts",
              call: "Broke every screen into independent units with variants and props.",
              cost: "Two sprints of upfront work before the payoff showed in demo build times.",
              changed: "New deals composed screens from the library, which grew from 8 to 31 components in six months.",
            },
            {
              title: "One config file, one brand skin",
              call: "Moved brand identity into one token configuration: colour, type, radius, elevation.",
              cost: "The schema took more definition than expected, and some bespoke requests still needed manual overrides.",
              changed: "A new bank's re-skin became a configuration pass, so design stopped being the blocker.",
            },
            {
              title: "Collapsing the time-critical steps",
              call: "Built a configuration layer that does brand application and component selection in one pass from the prospect's parameters.",
              cost: "One more layer for engineering to maintain, and highly bespoke requests still needed custom work.",
              changed: "The team could answer demo requests on timelines that weren't possible before, and sales cited it as a differentiator in competitive RFPs.",
            },
          ]}
        />
      </StudyChapter>

      <StudyScene
        id="impact"
        index={5}
        label="Impact"
        length={0.75}
        stage={
          <div className="flex flex-col gap-10">
            <CinemaRise from={0} to={0.2}>
              <SceneTitle>A system built for sales velocity.</SceneTitle>
              <SceneLede className="mt-5">The new flexibility strengthened Mastercard&apos;s position in high-value RFP cycles.</SceneLede>
            </CinemaRise>
            <CinemaSteps from={0.15} to={0.75}>
              <StudyFigures
                large
                items={[
                  { figure: "~10 → ~3", label: "Days to build a per-deal demo." },
                  { figure: <>8 → <CinemaCount from={8} to={31} start={0.35} end={0.68} /></>, label: "Components in the library, in six months." },
                  { figure: "1 file", label: "To re-skin the platform for a new bank." },
                ]}
              />
            </CinemaSteps>
          </div>
        }
      >
        <StudyFigure width="column">
          <StudyBars
            title="Per-deal demo turnaround"
            bars={[
              { label: "Before", value: "~10 days", width: 100 },
              { label: "After", value: "~3 days", width: 30, after: true },
            ]}
          />
        </StudyFigure>
      </StudyScene>

      <StudyScene
        id="reflection"
        index={6}
        label="Reflection"
        length={0.5}
        stage={
          <div>
            <CinemaRise from={0} to={0.45} y={64}>
              <SceneTitle size="xl">Customisation and consistency aren&apos;t a trade-off. They&apos;re a layering problem.</SceneTitle>
            </CinemaRise>
            <CinemaRise from={0.35} to={0.75} y={24}>
              <SceneLede className="mt-8">
                Once brand became a layer above components instead of a property of them, the system got fast without getting
                fragile.
              </SceneLede>
            </CinemaRise>
          </div>
        }
      >
        <StudyReflection
          next="Scope the token schema with engineering before promising it. It took more definition than anyone expected, and that surprise cost credibility."
          open="How far tokens stretch. The model holds only while bespoke overrides stay the exception."
        />
      </StudyScene>
    </div>
  )
}
