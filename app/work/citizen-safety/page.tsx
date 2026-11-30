import { CsHeroShell } from "@/components/case-study/cs-hero-shell"
import { CsProvenance } from "@/components/case-study/cs-provenance"
import { CsSummary } from "@/components/case-study/cs-summary"
import { AddLater } from "@/components/shared/add-later"
import { WorkFrame } from "@/components/sections/work/work-frame"
import { CinemaReel, CinemaRise, CinemaSteps } from "@/components/study/cinema"
import { StudyChapter, StudyFigure, StudyScreen } from "@/components/study/study-chapter"
import { SceneLede, SceneTitle, StudyOpening, StudyScene } from "@/components/study/study-scene"
import { StudyCalls, StudyFigures, StudyOptions, StudyReflection } from "@/components/study/study-blocks"
import {
  DashboardMock,
  DrorTimeline,
  ProductCompare,
  RevenueChart,
  SosSketch,
  WhatWasCut,
} from "@/components/study/dror-visuals"

const GAPS = [
  { finding: "Connectivity assumption", change: "Life360 needed constant internet. Patchy connectivity in smaller cities broke it when it mattered." },
  { finding: "English-first UI", change: "English-heavy onboarding. Our users needed icon-first, low-literacy design." },
  { finding: "Family tracking ≠ safety in India", change: "‘Track your family’ felt invasive. We made it an opt-in, mutual safety circle." },
  { finding: "68% drop-off in Life360 onboarding", change: "Tested Life360 with 15 Indian users. They dropped off at permissions, the English UI, and the smartphone assumption." },
]

export default function Page() {
  return (
    <div className="min-h-screen">
      <CsHeroShell
        transitionName="case-citizen-safety"
        breadcrumb={{ kind: "Case Study", category: "Product · 0→1 + Pivot", client: "Dror · 2020–2021" }}
        keywords={["Sole PM + Designer", "0→1 Product", "B2C → B2B Pivot"]}
        title="Two products, one pivot, eleven months"
        lede={
          <>
            Sole PM and designer at Dror: a 0→1 consumer launch, a <strong>COVID-forced B2B pivot</strong>, and a
            lesson in <strong>rented product-market fit</strong>.
          </>
        }
        meta={{
          role: "Sole PM + Designer · Frontend (React)",
          organisation: "DROR Labs (later Lythouse)",
          team: "10 people · sole product owner",
          duration: "11 months · 2020 – 2021",
          platform: "iOS + Android",
        }}
        readTime="3 min read"
        aside={<WorkFrame slug="citizen-safety" />}
      >
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <CsProvenance kind="shipped" label="Shipped to real users, 2020–2021" />
          <CsProvenance kind="internal" label="Company later wound down" />
        </div>
      </CsHeroShell>

      <StudyOpening
        slug="citizen-safety"
        label="The factory manager dashboard, recreated with illustrative figures"
        picture={<DashboardMock />}
      />

      <div className="ledger ledger-offset pb-8 pt-16">
        <CsSummary
          problem="A 10-person startup's consumer safety app lost its use case to COVID lockdowns before it could make money."
          role="Sole PM and designer, plus React frontend: PRDs at noon, design at night, code in the afternoons."
          outcome="The B2B pivot shipped in six weeks and reached ₹1.98Cr lifetime revenue, until restrictions lifted and the market went with them."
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
                <SceneTitle>The product didn&apos;t fail. The world changed, twice.</SceneTitle>
              </CinemaRise>
              <CinemaRise from={0.25} to={0.55} y={28}>
                <SceneLede className="mt-6">
                  We built the right product twice. Both times, an outside event made the market disappear. In a 10-person team,
                  I was the PM, the designer, and part of the frontend, in three blocks a day.
                </SceneLede>
              </CinemaRise>
            </div>
            <CinemaSteps from={0.1} to={0.6} className="col-span-12 min-w-0 md:col-span-6 md:col-start-7">
              <StudyFigure caption="Three acts, two forcing functions.">
                <DrorTimeline />
              </StudyFigure>
            </CinemaSteps>
          </div>
        }
      />

      <StudyScene
        id="the-call"
        index={2}
        label="The pivot"
        ink
        length={1}
        stage={
          <div className="ledger-grid items-center gap-y-10">
            <div className="col-span-12 min-w-0 md:col-span-5">
              <CinemaRise from={0} to={0.3}>
                <SceneTitle>The decision that changed everything.</SceneTitle>
              </CinemaRise>
              <CinemaRise from={0.2} to={0.45} y={28}>
                <SceneLede className="mt-6">
                  Near-zero revenue and an erased use case. Enterprises with essential workers needed what we&apos;d built,
                  packaged for B2B, so we prototyped in days, showed it to clients, and committed.
                </SceneLede>
              </CinemaRise>
            </div>
            <CinemaSteps from={0.2} to={0.85} className="col-span-12 min-w-0 md:col-span-7 md:col-start-6">
              <StudyFigure caption="The validation before committing.">
                <StudyFigures
                  items={[
                    { figure: "3 days", label: "Idea to working prototype." },
                    { figure: "~5", label: "Enterprises shown the prototype." },
                    { figure: "6 weeks", label: "Pivot decision to first B2B product." },
                  ]}
                />
              </StudyFigure>
            </CinemaSteps>
          </div>
        }
      >
        <StudyOptions
          question="Which product would we be?"
          options={[
            {
              title: "Keep iterating on consumer",
              verdict: "Nobody knew when cities would move again. Waiting spent runway on a use case that no longer existed.",
            },
            {
              title: "Pivot to B2B workplace safety",
              verdict: "A six-week rebuild with the same team, but the demand was real and the first contracts signed in the window.",
              chosen: true,
            },
          ]}
        />
      </StudyScene>

      <StudyScene
        id="the-work"
        index={3}
        label="The work"
        length={1}
        stage={
          <div className="flex flex-col gap-8">
            <CinemaRise from={0} to={0.15} className="ledger-grid items-end gap-y-3">
              <SceneTitle className="col-span-12 md:col-span-7">Two products, the same team, eleven months.</SceneTitle>
              <SceneLede className="col-span-12 md:col-span-4 md:col-start-9">
                A consumer safety app built for India, then a workplace safety product rebuilt for enterprise, with a dashboard I
                designed at night and coded in the afternoons.
              </SceneLede>
            </CinemaRise>
            <div className="-mx-[var(--gutter)] md:mx-0 md:[margin-inline:calc((100%-100vw)/2)]">
              <CinemaReel
                label="From the consumer app to the enterprise dashboard"
                items={[
                  {
                    key: "consumer",
                    label: "Act 1: a coded sketch of the consumer SOS app",
                    node: (
                      <div className="flex aspect-[16/10] items-center justify-center overflow-hidden rounded-[4px] bg-[#e9e7e1] ring-1 ring-foreground/[0.08]">
                        <div className="w-[22%]">
                          <SosSketch />
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: "enterprise",
                    label: "Act 3: the factory manager dashboard, recreated with illustrative figures",
                    node: (
                      <div className="flex aspect-[16/10] items-center overflow-hidden rounded-[4px] bg-[#f6f6f4] ring-1 ring-foreground/[0.08]">
                        <div className="mx-auto w-[88%]">
                          <DashboardMock />
                        </div>
                      </div>
                    ),
                  },
                ]}
              />
            </div>
          </div>
        }
      >
        <StudyScreen
          refLabel="Act 1 · Consumer app"
          title="India's Life360, built for India."
          note="Life360 existed, but it wasn't built for India. Testing it with Indian users showed where it broke."
        >
          <div className="ledger-grid items-center gap-y-10">
            <div className="col-span-12 lg:col-span-4">
              <SosSketch />
              <p className="ledger-label mt-4 text-center">A coded sketch of the V1 idea, not the shipped screen.</p>
            </div>
            <ol className="col-span-12 border-b border-border lg:col-span-7 lg:col-start-6">
              {GAPS.map((g, i) => (
                <li key={g.finding} data-settle style={{ ["--i" as string]: i }} className="grid gap-x-[var(--col-gap)] gap-y-1 border-t border-border py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
                  <p className="text-[16px] font-semibold leading-snug text-foreground">{g.finding}</p>
                  <p className="text-[15px] leading-snug text-muted-foreground">{g.change}</p>
                </li>
              ))}
              <li className="border-t border-border py-3">
                <AddLater block note="confirm the 68% Life360 drop-off. The Honasa study also cites “68%” for a different finding, so a reader may question both." />
              </li>
            </ol>
          </div>
        </StudyScreen>
        <StudyScreen
          refLabel="Act 3 · Enterprise rebuild"
          title="A compliance view for factory managers."
          note="Smart cards and phones detected when workers got too close for too long. Managers saw active workers, proximity events, compliance and at-risk zones, with weekly PDF reports added after the first client asked."
        >
          <StudyFigure caption="The factory manager dashboard, recreated with illustrative figures. React.js, designed and coded by me.">
            <DashboardMock />
          </StudyFigure>
        </StudyScreen>
        <StudyFigure width="column" caption="What changed between the two products.">
          <ProductCompare />
        </StudyFigure>
      </StudyScene>

      <StudyChapter id="decisions" index={4} label="Decisions" title="In a trust product, one failure loses the user.">
        <StudyCalls
          calls={[
            {
              title: "One reliable action, not a safety suite",
              call: "V1 requests included community reporting, live tracking, emergency calls, and driving tools. I shipped one action: one-tap SOS plus safety-circle setup.",
              cost: "A thinner V1 than stakeholders expected.",
              changed: "Zero critical failures in emergency response, and SOS reliability became the trust foundation.",
            },
            {
              title: "No confirmation screen for SOS",
              call: "A confirmation step tripled completion time under simulated stress in usability tests. One tap sends the SOS: speed over precision.",
              cost: "More accidental triggers, accepted for the seconds saved in real emergencies.",
            },
          ]}
        />
        <StudyFigure width="column" caption="What we cut from V1. Prioritisation is what you don't build.">
          <WhatWasCut />
        </StudyFigure>
      </StudyChapter>

      <StudyScene
        id="impact"
        index={5}
        label="Impact"
        length={0.75}
        stage={
          <div className="flex flex-col gap-10">
            <CinemaRise from={0} to={0.2}>
              <SceneTitle>Revenue tracked COVID, not product quality.</SceneTitle>
              <SceneLede className="mt-5">
                Company lifetime numbers, not just my 11 months. ₹1.98Cr sounds like a success. It isn&apos;t, against $494K
                (~₹4Cr) raised. We proved we could sell. We didn&apos;t prove the market would last.
              </SceneLede>
            </CinemaRise>
            <CinemaSteps from={0.15} to={0.75}>
              <StudyFigures
                large
                items={[
                  { figure: "₹1.98Cr", label: "Lifetime revenue, mostly B2B." },
                  { figure: "$494K", label: "Raised over 4 rounds, seed." },
                  { figure: "23rd", label: "Of 215 active competitors." },
                ]}
              />
            </CinemaSteps>
          </div>
        }
      >
        <StudyFigure width="column" caption="Company revenue by quarter against COVID restrictions. When restrictions lifted, revenue fell.">
          <RevenueChart />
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
              <SceneTitle size="xl">We built the right product for a temporary world.</SceneTitle>
            </CinemaRise>
            <CinemaRise from={0.35} to={0.75} y={24}>
              <SceneLede className="mt-8">
                Product-market fit that depends on an outside event isn&apos;t durable. Happy clients didn&apos;t matter once the
                reason to buy was gone. Now I ask what happens when the forcing function goes away.
              </SceneLede>
            </CinemaRise>
          </div>
        }
      >
        <StudyReflection
          next="Look for the non-emergency version of the product in parallel, from early 2021."
          open="Whether the do-everything rhythm translates. It's a survival posture; leading through other people is a different skill."
        />
      </StudyScene>
    </div>
  )
}
