"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { AsciiField } from "@/components/shared/ascii-field"
import { GlassPlate } from "@/components/sections/hero/glass-plate"
import { SectionHeader } from "@/components/shared/section-header"
import { approachScene, SPARK, TONE_FLOOR, TONES, type SceneLayout } from "./approach-scene"

/**
 * Approach: one ASCII stage the width of the screen (approach-scene.ts). An
 * illustration of the method at work fills the left of it, over a busy,
 * moving ground; the six steps sit on the right as a compact list on a pane
 * of glass, so the ground runs on under them, frosted. The heading (the
 * shared section header) sits on a patch of quiet paper.
 *
 * The scene is placed from the DOM: the empty "slot" says where the
 * illustration goes and the heading block says where the ground keeps quiet.
 */

const STEPS = [
  { q: "Identify what cannot move", body: "Set the fixed points first, so the team knows where it can move." },
  { q: "Map the moving parts", body: "See flows, handoffs, and edge cases before committing to a screen." },
  { q: "Choose the smallest proof", body: "Build the smallest version that proves the decision." },
  { q: "Prototype the risk", body: "Use the right fidelity for the unknown: sketch, Figma, content, code, or a demo." },
  { q: "Make alignment concrete", body: "Turn debate into a shared artifact: a rule, a flow, a prototype." },
  { q: "Systematise what works", body: "Turn proven decisions into components, templates, and docs." },
]


// The illustration's width and height in its own units, and where its
// visual centre sits (the hand reaches in from the left).
const ART_W = 2.3
const ART_H = 2.05
const ART_SHIFT = 0.3

// A fine shading ramp, light to dense, so the forms model smoothly at a
// small cell size.
const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"

export function ApproachSteps() {
  const fieldRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const quietRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  // Built once; the scene reads its layout every frame, so moving it needs
  // no re-render.
  const [{ motifs, place: placeScene }] = useState(() => {
    const scene = approachScene()
    return { motifs: scene.motifs, place: scene.place }
  })
  // 0 is the method at work; 1..6 the picture for the step under the pointer.
  const [picture, setPicture] = useState(0)

  useLayoutEffect(() => {
    const field = fieldRef.current
    const slot = slotRef.current
    const quiet = quietRef.current
    const card = cardRef.current
    if (!field || !slot || !quiet || !card) return
    const place = () => {
      const f = field.getBoundingClientRect()
      const s = slot.getBoundingClientRect()
      const q = quiet.getBoundingClientRect()
      const c = card.getBoundingClientRect()
      const texts = Array.from(quiet.querySelectorAll("h2, p")).map((el) => {
        const range = document.createRange()
        range.selectNodeContents(el)
        return range.getBoundingClientRect()
      }).filter((r) => r.width && r.height)
      const rect = (r: DOMRect, m: number) => ({
        x0: (r.left - m - f.left) / f.width,
        y0: (r.top - m - f.top) / f.height,
        x1: (r.right + m - f.left) / f.width,
        y1: (r.bottom + m - f.top) / f.height,
      })
      if (!f.width || !f.height) return
      const unit = Math.min(s.width / ART_W, s.height / ART_H)
      // A margin of paper around the heading.
      const m = 16
      const next: SceneLayout = {
        unit: unit / f.height,
        x: (s.left + s.width / 2 + ART_SHIFT * unit - f.left) / f.width,
        y: (s.top + s.height / 2 - f.top) / f.height,
        // Quiet only behind the title's and the intro's own text, so the
        // ground still runs between them across the header row.
        quiet: texts.length ? texts.map((r) => rect(r, m)) : [rect(q, m)],
        busy: [rect(c, 0)],
      }
      placeScene(next)
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(field)
    ro.observe(slot)
    ro.observe(quiet)
    ro.observe(card)
    return () => ro.disconnect()
  }, [placeScene])

  return (
    <div className="relative">
      {/* The stage: full bleed, behind everything in the section. */}
      <div
        ref={fieldRef}
        aria-hidden
        // Faded out at the top and foot, so the field rises out of the page
        // and sinks back into it rather than starting at a hard edge.
        // Touch screens get a still frame of it, which reads as noise, so
        // the stage (and the illustration's slot) is left out there.
        className="approach-stage absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 [mask-image:linear-gradient(to_bottom,transparent,#000_14%,#000_84%,transparent)]"
      >
        <AsciiField motifs={motifs} index={picture} cell={6} ramp={RAMP} fps={20} tones={TONES} toneFloor={TONE_FLOOR} spark={SPARK} className="absolute inset-0" />
      </div>

      <div className="pointer-events-none relative ledger-grid gap-y-8 py-10 md:py-14 lg:grid-rows-[auto_1fr] lg:py-16">
        {/* The same header as every other section: title left, intro right. */}
        <div ref={quietRef} className="col-span-12 self-start">
          <SectionHeader
            title="Approach"
            description="How I turn ambiguity into decisions teams can build from."
          />
        </div>

        {/* Where the illustration is drawn. Empty: the field paints it. */}
        <div ref={slotRef} aria-hidden className="approach-stage col-span-12 h-[320px] sm:h-[420px] lg:col-span-7 lg:col-start-1 lg:row-start-2 lg:h-[min(72svh,660px)]" />

        <div ref={cardRef} className="pointer-events-auto col-span-12 self-center lg:col-span-5 lg:col-start-8 lg:row-start-2">
          <GlassPlate className="approach-glass p-5 sm:p-6 md:p-7">
            {/* Pointing at a step turns the field into its picture. Decorative,
                so pointer only: the steps read the same without it. */}
            <ol onPointerLeave={() => setPicture(0)}>
              {STEPS.map((s, i) => (
                <li
                  key={s.q}
                  onPointerEnter={() => setPicture(i + 1)}
                  data-settle
                  style={{ ["--i" as string]: i + 2 }}
                  className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-4 border-border py-4 first:pt-0 last:pb-0 md:grid-cols-[5rem_minmax(0,1fr)] md:gap-x-5 md:py-5 [&:not(:last-child)]:border-b"
                >
                  <span aria-hidden className="approach-step-n pt-[0.08em]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="approach-step-title text-foreground">{s.q}</h3>
                    <p className="approach-step-body mt-2">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </GlassPlate>
        </div>
      </div>
    </div>
  )
}
