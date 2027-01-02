"use client"

import clsx from "clsx"
import { useId, useState } from "react"

/**
 * PlanR's logic, open to try (the case study's part 6). Each piece uses the
 * same limits as the app's code; the data is made up. Every control works
 * with a keyboard, and each result is a live region, so a screen reader
 * hears what changed. Without JavaScript each piece shows its first state.
 */

// ─── What happens to one sentence ───────────────────────────────────────────

const STAGES = ["Safety check", "Rules read it", "On-device model", "Checks", "A card", "Your tap"]

const SENTENCES: { say: string; on: boolean[]; steps: string[] }[] = [
  {
    say: "dentist tuesday at 3",
    on: [true, true, false, true, true, true],
    steps: ["Nothing risky.", "Reads add, Tuesday and 3:00 PM.", "Not needed.", "Looks for a clash. Fills in 60 minutes.", "New task: Dentist, Tue 22 Dec, 3:00–4:00 PM.", "Tap Add. Undo takes it back."],
  },
  {
    say: "dentist kal subah 10 baje",
    on: [true, true, false, true, true, true],
    steps: ["Nothing risky.", "Knows “kal subah” is tomorrow morning.", "Not needed.", "Looks for a clash. Fills in 60 minutes.", "New task: Dentist, Tue 22 Dec, 10:00–11:00 AM.", "Tap Add. Undo takes it back."],
  },
  {
    say: "what's on friday?",
    on: [true, true, false, false, false, false],
    steps: ["Nothing risky.", "Finds Friday’s tasks and lists them.", "Not needed.", "Nothing to check.", "No card, because nothing changes.", "Nothing to confirm."],
  },
  {
    say: "run a half marathon by april",
    on: [true, true, true, true, true, true],
    steps: ["A safe goal.", "Sees a goal with a deadline.", "Drafts the title, checkpoints and sessions.", "Keeps the weekly build-up gentle, then finds free days and times.", "The whole plan. Tap any row to edit it.", "Tap Create plan. Undo takes it back."],
  },
  {
    say: "ease up on the marathon",
    on: [true, true, true, true, true, true],
    steps: ["Nothing risky.", "Finds the plan you mean.", "Suggests which sessions to cut down.", "Keeps only changes that make sense.", "Each session, before and after.", "Tap Apply. Undo takes it back."],
  },
  {
    say: "add milk and move gym to 7",
    on: [true, true, false, false, true, true],
    steps: ["Nothing risky.", "Finds two requests. Today it can only do one at a time.", "Not needed.", "Nothing to check yet.", "Which first? Add milk, or move Gym to 7.", "Pick one. Doing both at once is planned."],
  },
]

export function SentencePath() {
  const [pick, setPick] = useState(0)
  const s = SENTENCES[pick]
  return (
    <div data-planr-path>
      <div role="group" aria-label="Pick a sentence" className="flex flex-wrap gap-2">
        {SENTENCES.map((x, i) => (
          <button
            key={x.say}
            type="button"
            aria-pressed={i === pick}
            onClick={() => setPick(i)}
            className={clsx(
              "min-h-10 border px-3 py-2 font-mono text-[13px] transition-colors duration-200",
              i === pick ? "border-foreground bg-foreground text-background" : "border-border text-foreground hover:border-foreground",
            )}
          >
            {x.say}
          </button>
        ))}
      </div>
      <ol aria-live="polite" className="mt-8 border-b border-border">
        {STAGES.map((stage, k) => (
          <li
            key={stage}
            className={clsx(
              "grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3 border-t border-border py-4 sm:grid-cols-[1.5rem_11rem_minmax(0,1fr)]",
              !s.on[k] && "text-muted-foreground",
            )}
          >
            <span
              aria-hidden
              className={clsx("mt-[0.3em] size-[11px] border", s.on[k] ? (k === 2 ? "border-accent bg-accent" : "border-foreground bg-foreground") : "border-border")}
            />
            <p className={clsx("ledger-label pt-[0.15em]", s.on[k] && "text-foreground")}>
              {stage}
              <span className="sr-only">{s.on[k] ? ": used" : ": skipped"}</span>
            </p>
            <p className="col-start-2 text-[15px] leading-snug sm:col-start-3">{s.steps[k]}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}

// ─── When do you really follow through ──────────────────────────────────────

const TIMES = [
  { key: "early", label: "Early morning", hours: "4–9 AM", in: "early in the morning", to: "early morning", start: 10 },
  { key: "morning", label: "Morning", hours: "9 AM–12 PM", in: "in the morning", to: "the morning", start: 8 },
  { key: "afternoon", label: "Afternoon", hours: "12–5 PM", in: "in the afternoon", to: "the afternoon", start: 7 },
  { key: "evening", label: "Evening", hours: "5–9 PM", in: "in the evening", to: "the evening", start: 6 },
  { key: "late", label: "Late", hours: "after 9 PM", in: "late in the evening", to: "late evening", start: 2 },
] as const

// The app's limits: 4 sessions before it judges, 50% or less is weak, 70% or more is strong.
const MIN_RECORD = 4
const WEAK = 0.5
const STRONG = 0.7
const pct = (r: number) => `${Math.round(r * 100)}%`

function band(done: number, record: number) {
  if (record < MIN_RECORD) return { key: "none", label: "Too early to say" } as const
  const r = done / record
  if (r <= WEAK) return { key: "weak", label: "Rarely works" } as const
  if (r >= STRONG) return { key: "strong", label: "Works well" } as const
  return { key: "mid", label: "In between" } as const
}

export function FollowThrough() {
  const id = useId()
  const [record, setRecord] = useState(12)
  const [planned, setPlanned] = useState<(typeof TIMES)[number]["key"]>("late")
  const [done, setDone] = useState<number[]>(TIMES.map((t) => t.start))

  const changeRecord = (n: number) => {
    setDone((d) => d.map((v) => Math.round((v / record) * n)))
    setRecord(n)
  }

  const rate = (i: number) => (record < MIN_RECORD ? null : done[i] / record)
  const cur = TIMES.findIndex((t) => t.key === planned)
  const ranked = TIMES.map((_, i) => i).filter((i) => rate(i) !== null).sort((a, b) => rate(b)! - rate(a)!)
  const best = ranked[0]

  let title: string
  let body: string
  let foot = ""
  if (rate(cur) === null) {
    title = "Nothing yet"
    body = "PlanR waits until it has at least 4 finished or missed sessions at a time of day."
    foot = "One good or bad day would mean nothing."
  } else if (rate(cur)! > WEAK) {
    title = "Nothing to change"
    body = `You finish ${pct(rate(cur)!)} of what you plan ${TIMES[cur].in}. PlanR leaves Gym where it is.`
  } else if (rate(best)! < STRONG) {
    title = "No better time to offer"
    body = "No time of day works well for you yet, so moving Gym wouldn’t help."
    foot = "PlanR looks at how much the whole week asks of you instead."
  } else {
    title = `Move Gym to ${TIMES[best].to}`
    body = `You finish ${pct(rate(cur)!)} of what you plan ${TIMES[cur].in}, and ${pct(rate(best)!)} ${TIMES[best].in}.`
    foot = "It only offers this when that time is free on every day Gym repeats."
  }

  return (
    <div data-planr-follow className="grid gap-x-[var(--col-gap)] gap-y-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div>
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <label className="flex flex-col gap-2">
            <span className="ledger-label">Gym is planned</span>
            <select
              value={planned}
              onChange={(e) => setPlanned(e.target.value as typeof planned)}
              className="min-h-10 border border-border bg-background px-3 text-[15px] text-foreground"
            >
              {TIMES.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2">
            <span className="ledger-label">Record</span>
            <select
              value={record}
              onChange={(e) => changeRecord(Number(e.target.value))}
              className="min-h-10 border border-border bg-background px-3 text-[15px] text-foreground"
            >
              <option value={12}>12 sessions each</option>
              <option value={3}>3 sessions each</option>
            </select>
          </label>
        </div>
        <ul className="mt-6 border-b border-border">
          {TIMES.map((t, i) => {
            const b = band(done[i], record)
            return (
              <li key={t.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-t border-border py-4 sm:grid-cols-[9rem_minmax(0,1fr)_8rem]">
                <label htmlFor={`${id}-${t.key}`} className="col-start-1 row-start-1 text-[15px] font-medium text-foreground">
                  {t.label} <span className="ledger-label block">{t.hours}</span>
                </label>
                <input
                  id={`${id}-${t.key}`}
                  type="range"
                  min={0}
                  max={record}
                  step={1}
                  value={done[i]}
                  aria-valuetext={`${done[i]} of ${record} finished`}
                  onChange={(e) => setDone((d) => d.map((v, j) => (j === i ? Number(e.target.value) : v)))}
                  className="col-span-2 row-start-2 w-full accent-[var(--accent)] sm:col-span-1 sm:col-start-2 sm:row-start-1"
                />
                <p className="col-start-2 row-start-1 text-right text-[14px] tabular-nums sm:col-start-3">
                  <span className="font-medium text-foreground">
                    {done[i]} of {record}
                  </span>
                  <span className={clsx("block", b.key === "strong" ? "text-accent" : "text-muted-foreground")}>{b.label}</span>
                </p>
              </li>
            )
          })}
        </ul>
      </div>
      <div aria-live="polite" className="self-start border-t border-foreground pt-5">
        <p className="ledger-label">PlanR would say</p>
        <p className="mt-3 text-[clamp(1.375rem,2vw,1.75rem)] font-[700] leading-tight tracking-[-0.02em] text-foreground">{title}</p>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
        {foot && <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{foot}</p>}
      </div>
    </div>
  )
}

// ─── Is next week too full ──────────────────────────────────────────────────

// Eight past weeks; PlanR takes the middle one (the median), so one bad week
// doesn't count against you. 1.15 times usual is a stretch, 1.5 times too much.
const PAST = [10, 12, 11, 4, 11, 13, 9, 12]
const USUAL = 11
const hm = (h: number) => `${Math.floor(h)}h${h % 1 ? " 30m" : ""}`

export function WeekLoad() {
  const id = useId()
  const [hours, setHours] = useState(14.5)
  const x = hours / USUAL
  const level = x >= 1.5 ? "too" : x >= 1.15 ? "stretch" : "fits"
  const max = 20

  return (
    <div data-planr-week className="grid gap-x-[var(--col-gap)] gap-y-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div>
        <div className="flex h-44 items-end gap-2" aria-hidden>
          {PAST.map((h, i) => (
            <div key={i} className="flex h-full flex-1 flex-col justify-end">
              <span className="block bg-foreground/25" style={{ height: `${(h / max) * 100}%` }} />
              <span className="ledger-label mt-2 text-center">{h}h</span>
            </div>
          ))}
          <div className="flex h-full flex-1 flex-col justify-end">
            <span
              className={clsx("block transition-[height] duration-200", level === "fits" ? "bg-foreground" : "bg-accent")}
              style={{ height: `${(hours / max) * 100}%` }}
            />
            <span className="ledger-label mt-2 text-center text-foreground">Next</span>
          </div>
        </div>
        <p className="sr-only">The last eight weeks: {PAST.map((h) => `${h}h`).join(", ")}.</p>
        <p className="mt-6 text-[15px] text-muted-foreground">
          You usually finish <span className="font-medium text-foreground">11h</span>
        </p>
        <label htmlFor={id} className="mt-5 flex items-baseline justify-between gap-4">
          <span className="ledger-label">Planned for next week</span>
          <span className="text-[15px] font-medium tabular-nums text-foreground">{hm(hours)}</span>
        </label>
        <input
          id={id}
          type="range"
          min={6}
          max={20}
          step={0.5}
          value={hours}
          aria-valuetext={hm(hours)}
          onChange={(e) => setHours(Number(e.target.value))}
          className="mt-3 w-full accent-[var(--accent)]"
        />
      </div>
      <div aria-live="polite" className="self-start border-t border-foreground pt-5">
        <p className="ledger-label">PlanR would say</p>
        <p className="mt-3 text-[clamp(1.375rem,2vw,1.75rem)] font-[700] leading-tight tracking-[-0.02em] text-foreground">
          {{ fits: "This week fits", stretch: "This is a stretch", too: "This is too much" }[level]}
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          Next week asks for {hm(hours)}. {level === "fits" ? "You usually finish 11h." : `That is ${x.toFixed(1)} times what you usually finish.`}
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          {level === "fits" ? "PlanR leaves it alone." : "It drafts a lighter week, by skipping what you finish least, down to about 12h."}
        </p>
      </div>
    </div>
  )
}
