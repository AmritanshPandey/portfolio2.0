"use client"

import clsx from "clsx"
import { useRef, useState, type ReactNode } from "react"

/**
 * PlanR's three moments (the case study's part 5), drawn from the app's code
 * and wording with example data, and working: Add and Undo, Do it today and
 * Undo, and the week whose ticks change the total. A mockup keeps its own
 * palette and radii (someone else's interface). Each phone says what changed
 * in a live region.
 */

const PHONE_TEXT = "text-[#111]"

function Phone({ label, children, status }: { label: string; children: ReactNode; status: string }) {
  return (
    <div className="mx-auto w-full max-w-[300px]">
      <div data-keep-radius className="rounded-[2.4rem] border border-[#2a2a2c] bg-[#1b1b1d] p-[9px]">
        <div
          role="group"
          aria-label={label}
          className={clsx("flex aspect-[393/700] flex-col overflow-hidden rounded-[1.9rem] bg-[#F6F5F2] px-4 pb-4 pt-7 text-[13px] leading-snug", PHONE_TEXT)}
        >
          {children}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  )
}

const btn = "inline-flex min-h-9 items-center justify-center rounded-[10px] px-3 text-[13px] font-semibold"

/** Say it, and check it: one sentence becomes a card, and nothing changes until the tap. */
export function PhoneSayIt() {
  const [state, setState] = useState<"card" | "done" | "no">("card")
  const [status, setStatus] = useState("")
  const undo = useRef<HTMLButtonElement>(null)
  const add = useRef<HTMLButtonElement>(null)

  return (
    <Phone label="PlanR chat: dentist tuesday at 3" status={status}>
      <p className="ml-auto max-w-[80%] rounded-[14px] bg-[#111] px-3 py-2 text-white">dentist tuesday at 3</p>
      <div className="mt-4 space-y-3">
        {state === "card" && (
          <>
            <p className="text-[#555]">Here it is. Nothing changes until you tap.</p>
            <div className="rounded-[14px] border border-[#dcdad4] bg-white p-3">
              <p className="text-[14px] font-semibold">Dentist</p>
              <p className="mt-1 text-[#555]">Tue 22 Dec, 3:00–4:00 PM</p>
              <div className="mt-3 flex gap-2">
                <button
                  ref={add}
                  type="button"
                  className={clsx(btn, "bg-[#111] text-white")}
                  onClick={() => {
                    setState("done")
                    setStatus("Added Dentist.")
                    requestAnimationFrame(() => undo.current?.focus({ preventScroll: true }))
                  }}
                >
                  Add
                </button>
                <button type="button" className={clsx(btn, "border border-[#cfcdc6]")} onClick={() => setStatus("In the app, this opens the full editor.")}>
                  Edit
                </button>
                <button
                  type="button"
                  className={clsx(btn, "text-[#555]")}
                  onClick={() => {
                    setState("no")
                    setStatus("Nothing changed.")
                  }}
                >
                  Not now
                </button>
              </div>
            </div>
          </>
        )}
        {state === "done" && (
          <div className="rounded-[14px] border border-[#dcdad4] bg-white p-3">
            <p>Added Dentist. Tue 22 Dec at 3:00 PM.</p>
            <button
              ref={undo}
              type="button"
              className={clsx(btn, "mt-3 border border-[#cfcdc6]")}
              onClick={() => {
                setState("card")
                setStatus("Undone. Everything is back as it was.")
                requestAnimationFrame(() => add.current?.focus({ preventScroll: true }))
              }}
            >
              Undo
            </button>
          </div>
        )}
        {state === "no" && (
          <div className="space-y-3">
            <p className="text-[#555]">OK, nothing changed.</p>
            <button type="button" className={clsx(btn, "border border-[#cfcdc6]")} onClick={() => setState("card")}>
              Say it again
            </button>
          </div>
        )}
      </div>
    </Phone>
  )
}

const TODAY = [
  { name: "Drink water", meta: "0.5/2 L" },
  { name: "Deep work", meta: "9:00 AM" },
  { name: "Reading", meta: "8:30 PM" },
]

/** One suggestion a day: a slipped run, a free slot, and one tap to take it. */
export function PhoneToday() {
  const [taken, setTaken] = useState(false)
  const [status, setStatus] = useState("")
  const undo = useRef<HTMLButtonElement>(null)
  const take = useRef<HTMLButtonElement>(null)
  const items = taken ? [...TODAY.slice(0, 2), { name: "Easy run", meta: "5:00 PM" }, TODAY[2]] : TODAY

  return (
    <Phone label="PlanR today, with one suggestion" status={status}>
      <div className="flex items-baseline justify-between">
        <p className="text-[18px] font-semibold">Today</p>
        <p className="text-[#555] tabular-nums">{taken ? "2/7 done" : "2/6 done"}</p>
      </div>
      {!taken ? (
        <div className="mt-4 rounded-[14px] border border-[#dcdad4] bg-white p-3">
          <p className="font-semibold">Easy run slipped yesterday</p>
          <p className="mt-1 text-[#555]">You’re free then. Do it today, 5:00–5:45 PM</p>
          <button
            ref={take}
            type="button"
            className={clsx(btn, "mt-3 bg-[#111] text-white")}
            onClick={() => {
              setTaken(true)
              setStatus("Easy run is on today at 5 PM.")
              requestAnimationFrame(() => undo.current?.focus({ preventScroll: true }))
            }}
          >
            Do it today
          </button>
        </div>
      ) : (
        <div className="mt-4 flex items-center justify-between rounded-[14px] border border-[#dcdad4] bg-white p-3">
          <p>Easy run is on today.</p>
          <button
            ref={undo}
            type="button"
            className={clsx(btn, "border border-[#cfcdc6]")}
            onClick={() => {
              setTaken(false)
              setStatus("Undone.")
              requestAnimationFrame(() => take.current?.focus({ preventScroll: true }))
            }}
          >
            Undo
          </button>
        </div>
      )}
      <ul className="mt-4 divide-y divide-[#e6e4de] rounded-[14px] bg-white px-3">
        {items.map((t) => (
          <li key={t.name} className="flex justify-between py-2.5">
            <span>{t.name}</span>
            <span className="text-[#555] tabular-nums">{t.meta}</span>
          </li>
        ))}
      </ul>
    </Phone>
  )
}

const CHANGES = [
  { id: "dentist", group: "Left over", name: "Book dentist", meta: "Tue 5:00–5:30 PM", minutes: 30 },
  { id: "side", group: "A lighter week", name: "Skip Side project, Sat", meta: "Done 3 of the last 8", minutes: -120 },
  { id: "vocab", group: "A lighter week", name: "Skip Vocabulary, Wed and Fri", meta: "Done 5 of the last 12", minutes: -60 },
]
const PLANNED = 870
const say = (m: number) => `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`

/** A week you can finish: next week arrives drafted, and every change is a tick. */
export function PhoneWeek() {
  const [on, setOn] = useState<Record<string, boolean>>({ dentist: true, side: true, vocab: true })
  const [used, setUsed] = useState(false)
  const [status, setStatus] = useState("")
  const total = PLANNED + CHANGES.reduce((s, c) => s + (on[c.id] ? c.minutes : 0), 0)
  const any = CHANGES.some((c) => on[c.id])

  return (
    <Phone label="PlanR next week, drafted" status={status}>
      <p className="text-[18px] font-semibold">Next week</p>
      <p className="mt-1 text-[#555]">{say(PLANNED)} planned. You usually finish 11h.</p>
      <p className="mt-2">
        With these changes: <span className="font-semibold tabular-nums">{say(total)}</span>
      </p>
      <div className="mt-3 space-y-2">
        {CHANGES.map((c, i) => (
          <div key={c.id}>
            {(i === 0 || CHANGES[i - 1].group !== c.group) && <p className="mb-1 mt-2 text-[12px] text-[#555]">{c.group}</p>}
            <button
              type="button"
              role="checkbox"
              aria-checked={on[c.id]}
              disabled={used}
              onClick={() => {
                const next = { ...on, [c.id]: !on[c.id] }
                setOn(next)
                setStatus(`With these changes: ${say(PLANNED + CHANGES.reduce((s, x) => s + (next[x.id] ? x.minutes : 0), 0))}.`)
              }}
              className="flex w-full items-start gap-2 rounded-[12px] border border-[#dcdad4] bg-white p-2.5 text-left disabled:opacity-60"
            >
              <span aria-hidden className={clsx("mt-[2px] grid size-4 shrink-0 place-items-center rounded-[4px] border", on[c.id] ? "border-[#111] bg-[#111] text-white" : "border-[#aaa]")}>
                {on[c.id] && <svg viewBox="0 0 12 12" className="size-3"><path d="M2.5 6.2l2.4 2.4 4.6-5" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>}
              </span>
              <span>
                <span className="block font-medium">{c.name}</span>
                <span className="block text-[12px] text-[#555]">{c.meta}</span>
              </span>
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          const next = !used
          setUsed(next)
          setStatus(next ? (any ? "Next week is set." : "Next week stays as it is.") : "Undone.")
        }}
        className={clsx(btn, "mt-auto w-full", used ? "border border-[#cfcdc6]" : "bg-[#111] text-white")}
      >
        {used ? (any ? "Next week is set. Undo" : "Next week stays as it is. Undo") : any ? "Use this week" : "Keep it as it is"}
      </button>
    </Phone>
  )
}
