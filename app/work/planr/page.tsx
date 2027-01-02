import clsx from "clsx"
import { CsHeroShell } from "@/components/case-study/cs-hero-shell"
import { CsProvenance } from "@/components/case-study/cs-provenance"
import { CsSummary } from "@/components/case-study/cs-summary"
import { StudyChapter, StudyFigure, StudyScreen } from "@/components/study/study-chapter"
import { StudyBars, StudyFigures, StudyOptions } from "@/components/study/study-blocks"
import { FollowThrough, SentencePath, WeekLoad } from "@/components/study/planr-logic"
import { PhoneSayIt, PhoneToday, PhoneWeek } from "@/components/study/planr-phones"

// PlanR, from the draft in portfolio-documents/planr-case-study.html. Only
// facts the draft states; every part it leaves for the owner (a link, users,
// a real week, real screens, tests with people, how Claude Code was used, one
// honest answer) is left out rather than shown as a gap. Hidden until then
// (layout.tsx).

// ─── Pictures ────────────────────────────────────────────────────────────────

const DAYS = ["M", "T", "W", "T", "F", "S", "S"]
const TIMES = ["Early", "Morning", "Afternoon", "Evening", "Late"]
// Sessions finished out of 8, by time of day (rows) and day (columns). Example data.
const FIN = [
  [7, 7, 7, 6, 7, 6, 5],
  [6, 6, 5, 7, 6, 5, 5],
  [5, 5, 6, 5, 5, 3, 5],
  [5, 4, 5, 5, 3, 3, 5],
  [2, 2, 3, 1, 1, 2, 3],
]

/** The hero: eight weeks of one person's follow-through, by day and time of day. */
function FollowGrid() {
  return (
    <figure
      data-planr-grid
      className="rounded-[4px] bg-foreground/[0.04] p-5 ring-1 ring-inset ring-foreground/[0.08] sm:p-7"
    >
      <div
        role="img"
        aria-label="Sessions finished out of 8, by day and time of day. Early mornings finish most often, late evenings least. Example data."
        className="grid grid-cols-[4.75rem_repeat(7,minmax(0,1fr))] gap-1.5"
      >
        {FIN.map((row, j) => (
          <div key={TIMES[j]} className="contents">
            <span className="ledger-label self-center">{TIMES[j]}</span>
            {row.map((n, i) => (
              <span key={i} className="relative aspect-square bg-foreground/[0.06]">
                <span
                  className={clsx("absolute inset-x-0 bottom-0", n / 8 >= 0.7 ? "bg-accent" : n / 8 <= 0.5 ? "bg-foreground/30" : "bg-foreground/60")}
                  style={{ height: `${(n / 8) * 100}%` }}
                />
              </span>
            ))}
          </div>
        ))}
        <span />
        {DAYS.map((d, i) => (
          <span key={i} className="ledger-label text-center">
            {d}
          </span>
        ))}
      </div>
      <figcaption className="ledger-label mt-5">Taller means finished more often, out of 8. Example data.</figcaption>
    </figure>
  )
}

const MONTHS = [
  { m: "Apr", n: 13, note: "First version, on the web" },
  { m: "May", n: 74 },
  { m: "Jun", n: 44 },
  { m: "Jul", n: 27 },
  { m: "Aug", n: 173 },
  { m: "Sep", n: 30, note: "iPhone app started" },
  { m: "Oct", n: 70, note: "Follow-through logic" },
  { m: "Nov", n: 146 },
  { m: "Dec", n: 427, note: "On-device AI, then a simpler app" },
]

function Commits() {
  const max = Math.max(...MONTHS.map((x) => x.n))
  return (
    <figure>
      <div className="flex h-56 items-end gap-2 sm:gap-3">
        {MONTHS.map((x) => (
          <div key={x.m} className="flex h-full min-w-0 flex-1 flex-col justify-end">
            <span className="ledger-label mb-1 text-center text-foreground tabular-nums">{x.n}</span>
            <span className={clsx("block", x.note ? "bg-accent" : "bg-foreground/25")} style={{ height: `${(x.n / max) * 80}%` }} />
            <span className="ledger-label mt-2 text-center">{x.m}</span>
          </div>
        ))}
      </div>
      <ul className="mt-6 grid gap-x-[var(--col-gap)] gap-y-2 border-t border-border pt-4 sm:grid-cols-2">
        {MONTHS.filter((x) => x.note).map((x) => (
          <li key={x.m} className="text-[15px] text-muted-foreground">
            <span className="ledger-label mr-3 text-foreground">{x.m}</span>
            {x.note}
          </li>
        ))}
      </ul>
      <figcaption className="ledger-label mt-4">Saved code changes each month, April to 30 December 2026.</figcaption>
    </figure>
  )
}

/** Ruled rows: a label and a line. */
function Rows({ rows, className }: { rows: { ref: string; body: string }[]; className?: string }) {
  return (
    <dl className={clsx("border-b border-border", className)}>
      {rows.map((r) => (
        <div key={r.ref} className="grid gap-x-[var(--col-gap)] gap-y-1 border-t border-border py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <dt className="text-[16px] font-semibold leading-snug text-foreground">{r.ref}</dt>
          <dd className="max-w-[62ch] text-[15px] leading-relaxed text-muted-foreground">{r.body}</dd>
        </div>
      ))}
    </dl>
  )
}

function Columns({ cols }: { cols: { title: string; items: string[] }[] }) {
  return (
    <div className="grid gap-x-[var(--col-gap)] gap-y-10 md:grid-cols-3">
      {cols.map((c) => (
        <div key={c.title}>
          <p className="ledger-label mb-3 text-foreground">{c.title}</p>
          <ul className="border-b border-border">
            {c.items.map((it) => (
              <li key={it} className="border-t border-border py-3 text-[15px] leading-snug text-foreground/80">
                {it}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function Page() {
  return (
    <div className="min-h-screen">
      <CsHeroShell
        breadcrumb={{ kind: "Case Study", category: "Product, design and development", client: "PlanR" }}
        keywords={["Product", "Design", "Development", "On-device AI"]}
        title={
          <>
            I built a planner that learns when you <em className="not-italic text-accent">actually follow through</em>.
          </>
        }
        lede={
          <>
            Rules read your record and decide. Apple&apos;s on-device model helps with the words.{" "}
            <strong>Nothing in your week changes until you tap.</strong>
          </>
        }
        meta={{
          role: "Product, design and development",
          timeline: "April 2026 to now",
          platform: "iPhone, web and desktop web",
          status: "Not on the App Store yet",
        }}
        readTime="6 min read"
        aside={<FollowGrid />}
      >
        <CsProvenance kind="exploration" label="Self-directed · not on the App Store yet" />
      </CsHeroShell>

      <div className="ledger ledger-offset pb-8 pt-16">
        <CsSummary
          problem="Goals are easy to write down. They are hard to connect to this week’s work, so they fade."
          role="I designed and built a planner that looks at what you finish, then suggests small changes to your week. The AI runs on the phone."
          outcome="30 of 36 plan drafts pass my checks. It was 10 before I gave the on-device model worked examples."
        />
      </div>

      <StudyChapter
        id="tension"
        index={1}
        label="The tension"
        title="A planner repeats your week, even the parts that never happen."
        lede="Most planners show the misses. They don’t say the time is the problem."
      >
        <StudyFigure width="column" caption="Eight weeks of one goal, as an example.">
          <StudyBars
            title="Gym, sessions finished out of 8"
            bars={[
              { label: "Tue 9 PM", value: "2 of 8", width: 25 },
              { label: "Sat 7 AM", value: "7 of 8", width: 87.5, after: true },
            ]}
          />
        </StudyFigure>
        <div className="ledger-offset grid gap-x-[var(--col-gap)] gap-y-8 md:grid-cols-2">
          <div>
            <p className="ledger-label mb-3 text-foreground">Who it’s for</p>
            <p className="max-w-[52ch] text-[15px] leading-relaxed text-muted-foreground">
              People with goals of their own, in fitness, learning or work, and nobody chasing them. Phones are for doing the next
              thing, desktop is for planning.
            </p>
          </div>
          <div>
            <p className="ledger-label mb-3 text-foreground">What I kept it from becoming</p>
            <ul className="border-b border-border">
              {["A habit game", "A team project tool", "A plain calendar"].map((x) => (
                <li key={x} className="border-t border-border py-3 text-[15px] text-foreground/80">
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </StudyChapter>

      <StudyChapter
        id="the-call"
        index={2}
        label="The call"
        title="I let rules decide, and kept the AI for words."
        lede="A wrong time in someone’s week costs more trust than a clumsy sentence."
      >
        <StudyOptions
          question="Who decides what goes in your week?"
          options={[
            {
              title: "The model does it all",
              verdict: "For: less code, freer wording. Against: in my tests it mixed up days, and made plans out of errands.",
            },
            {
              title: "A cloud model",
              verdict: "For: it understands the most. Against: it costs money each time, needs a connection, and sends the schedule off the phone.",
            },
            {
              title: "Rules first, the model for the rest",
              verdict:
                "For: quick, private and testable. Everyday requests work with the AI switched off. Against: the rules need upkeep, and know English plus a little Hinglish.",
              chosen: true,
            },
          ]}
        />
        <p className="ledger-offset ledger-label max-w-[72ch]">
          From my design note of 20 December 2026. Apple says its on-device model isn’t made for world knowledge or advanced reasoning
          (WWDC25, Meet the Foundation Models framework).
        </p>
      </StudyChapter>

      <StudyChapter
        id="the-work"
        index={3}
        label="The work"
        title="Three moments, in the order I built them."
        lede="Suggestions aren’t much use if the app can’t act on them, so acting came first. Tap the buttons to try each one."
      >
        <StudyScreen
          refLabel="01 · Say it, and check it"
          title="One sentence is enough."
          note="The card shows every guess, so a wrong day is caught before it’s saved."
        >
          <PhoneSayIt />
        </StudyScreen>
        <StudyScreen
          refLabel="02 · One suggestion a day"
          title="Not a feed of tips."
          note="If nothing is worth changing, no card appears."
        >
          <PhoneToday />
        </StudyScreen>
        <StudyScreen
          refLabel="03 · A week you can finish"
          title="Next week arrives drafted."
          note="It never cuts work you finish 70% of the time, or a goal with a checkpoint due in two weeks."
        >
          <PhoneWeek />
        </StudyScreen>
        <p className="ledger-offset ledger-label max-w-[72ch]">
          Drawn from the app’s code and wording, with example data.
        </p>
        <StudyScreen
          refLabel="04 · I also took words away"
          title="A new person met nine ideas before PlanR helped them. I’m bringing that down to two."
          note="Part built. The new goal page waits for the five-person test."
        >
          <div className="ledger-offset grid gap-x-[var(--col-gap)] gap-y-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <ul aria-label="Before: nine ideas" className="flex flex-wrap gap-2">
              {["Plan", "Milestone", "Routine", "Subtask", "Block", "Tracker", "Category", "Goal", "Task"].map((w) => (
                <li key={w} className="border border-border px-3 py-1.5 text-[14px] text-muted-foreground">
                  {w}
                </li>
              ))}
            </ul>
            <ul aria-label="After: two ideas" className="flex flex-wrap gap-2">
              {["Goal", "Task"].map((w) => (
                <li key={w} className="border border-foreground px-3 py-1.5 text-[14px] font-medium text-foreground">
                  {w}
                </li>
              ))}
            </ul>
          </div>
        </StudyScreen>
      </StudyChapter>

      <StudyChapter
        id="how-it-thinks"
        index={4}
        label="How PlanR thinks"
        title="Try the logic yourself."
        lede="These use the same limits as the app’s code. The data is made up."
      >
        <StudyScreen
          refLabel="01 · One sentence"
          title="What happens to one sentence?"
          note="Pick one and follow it. The model only wakes up when the rules can’t finish the job."
        >
          <div className="ledger-offset">
            <SentencePath />
            <p className="mt-6 max-w-[62ch] text-[15px] leading-relaxed text-muted-foreground">
              Safety always comes first. A goal that could hurt someone gets a warning, and a message from someone in distress gets a
              helpline, not a plan.
            </p>
          </div>
        </StudyScreen>
        <StudyScreen
          refLabel="02 · Follow-through"
          title="When do you really follow through?"
          note="Slide how often you finish what you plan at each time of day, over the last eight weeks."
        >
          <div className="ledger-offset">
            <FollowThrough />
          </div>
        </StudyScreen>
        <StudyScreen
          refLabel="03 · Weekly load"
          title="Is next week too full?"
          note="PlanR takes the middle of your last eight weeks, so one bad week doesn’t count against you. Slide to fill next week."
        >
          <div className="ledger-offset">
            <WeekLoad />
          </div>
        </StudyScreen>
        <StudyScreen
          refLabel="04 · Slipping"
          title="Why does a task keep slipping?"
          note="PlanR looks once you finish 40% or less over four weeks, and missed two of the last three. It takes the first reason that fits."
        >
          <Rows
            className="ledger-offset"
            rows={[
              { ref: "Only some days fail", body: "Look at those days. The good days stay as they are." },
              { ref: "It sits at a weak time, and a strong one is free", body: "Offer to move it there." },
              { ref: "It takes an hour or more", body: "Offer half the length." },
              { ref: "None of these", body: "Ask you to review it. It doesn’t guess." },
            ]}
          />
        </StudyScreen>
        <StudyScreen
          refLabel="05 · Goals"
          title="How is a goal judged?"
          note="By how much of the last two weeks got done. PlanR waits for a week of record first. A goal with its own number, such as 35 km, is judged by the date it will get there instead. A checkpoint can also speak for a plan."
        >
          <div className="ledger-offset grid grid-cols-3 border-y border-foreground">
            {[
              { name: "Off track", range: "0–34%" },
              { name: "Behind", range: "35–69%" },
              { name: "On pace", range: "70% and up", on: true },
            ].map((b, i) => (
              <div key={b.name} className={clsx("py-5 pr-4", i > 0 && "border-l border-border pl-4")}>
                <p className={clsx("text-[16px] font-semibold", b.on ? "text-accent" : "text-foreground")}>{b.name}</p>
                <p className="ledger-label mt-1 tabular-nums">{b.range}</p>
              </div>
            ))}
          </div>
        </StudyScreen>
        <StudyScreen refLabel="06 · Who decides" title="Who decides what?">
          <Rows
            className="ledger-offset"
            rows={[
              { ref: "Rules", body: "Dates, free times, limits, verdicts and safety." },
              { ref: "Model", body: "Titles, checkpoints, rough session sizes, the weekly note." },
              { ref: "You", body: "Every change, with one tap, and Undo." },
            ]}
          />
        </StudyScreen>
      </StudyChapter>

      <StudyChapter
        id="impact"
        index={5}
        label="The result"
        title="I tested the AI first. People come next."
        lede="Measured on Apple’s on-device model on a Mac, 20 to 22 December 2026. The sets are small, and I wrote the requests as well as the fixes, so expect less in real use."
      >
        <div className="ledger-offset space-y-12">
          <StudyBars
            title="Building a plan: drafts that passed every check, 18 goals run twice each"
            bars={[
              { label: "Before", value: "10 of 36", width: (10 / 36) * 100 },
              { label: "After", value: "30 of 36", width: (30 / 36) * 100, after: true },
            ]}
          />
          <StudyBars
            title="Reading one sentence: right task, day and time, by rules alone, with no AI call"
            bars={[
              { label: "Before", value: "11 of 32", width: (11 / 32) * 100 },
              { label: "After", value: "32 of 32", width: 100, after: true },
            ]}
          />
          <StudyFigures
            items={[
              { figure: "22 of 24", label: "New sentences, read right the first time." },
              { figure: "7 of 11", label: "Still weak: changing a plan. It sometimes changes a session you didn’t mention. Measured on 20 December." },
            ]}
          />
        </div>
        <div className="ledger-offset">
          <p className="ledger-label mb-4 text-foreground">What I’ll measure with people</p>
          <StudyFigures
            items={[
              { figure: "2 min", label: "From opening PlanR to a first finished task, without help." },
              { figure: "1 a day", label: "Suggestions people accept more often than they dismiss." },
              { figure: "1 min", label: "From opening next week’s draft to using it." },
            ]}
          />
        </div>
      </StudyChapter>

      <StudyChapter
        id="who-did-what"
        index={6}
        label="Who did what"
        title="One person, three jobs."
      >
        <div className="ledger-offset">
          <Columns
            cols={[
              {
                title: "Product",
                items: [
                  "Named the problem and the promise",
                  "32 design notes, with what I decided and why",
                  "Set the order: act, then suggest, then plan the week",
                ],
              },
              {
                title: "Design",
                items: ["One system for iPhone, web and desktop", "Green is kept for progress", "No confetti, mascots or badges"],
              },
              {
                title: "Development",
                items: [
                  "iPhone app in React Native, web app in Next.js",
                  "One set of rules shared by both",
                  "About 3,500 automated tests",
                ],
              },
            ]}
          />
        </div>
        <StudyScreen refLabel="How it fits together" title="One shared set of rules, written once in TypeScript, so no rule is built twice.">
          <Rows
            className="ledger-offset"
            rows={[
              { ref: "iPhone app", body: "React Native, with a small Swift bridge to Apple’s model." },
              { ref: "Web and desktop", body: "Next.js. A small model can run in a desktop browser." },
              { ref: "Reminders", body: "A small server job, for people who turn them on." },
              { ref: "On your device", body: "Everything is saved here first, and works offline." },
              { ref: "In the cloud, if you sign in", body: "Sync between devices and daily backups." },
            ]}
          />
        </StudyScreen>
        <StudyScreen refLabel="Eight months of building" title="Built since April 2026.">
          <div className="ledger-offset">
            <Commits />
          </div>
        </StudyScreen>
      </StudyChapter>

      <StudyChapter
        id="reflection"
        index={7}
        label="What’s next"
        title="The AI already works. Next I want it easier to see, change and trust."
        lede="Planned, not built."
      >
        <Rows
          className="ledger-offset"
          rows={[
            { ref: "One line about today", body: "Rules write it from the plan itself. The model runs only when you tap Check in." },
            { ref: "Change it in the chat", body: "Pick another day on the card itself. Undo will take back that one change, not everything since." },
            { ref: "A messy note becomes a goal", body: "A goal, a date and three first steps. Rules read the date, not the model." },
            { ref: "A week in one card", body: "What happened, and one change to make. Six changes is homework." },
          ]}
        />
        <p className="ledger-offset max-w-[62ch] text-[15px] leading-relaxed text-muted-foreground">
          Phones that can’t run the AI will simply show PlanR without it.
        </p>
      </StudyChapter>
    </div>
  )
}
