import type { ReactNode } from "react"
import { BankScreen } from "@/components/case-study/cs-brand-skin-compare"
import { DashboardMock } from "@/components/study/dror-visuals"
import { EmailAnatomy } from "@/components/study/email-visuals"
import { partnerBankSkins } from "@/lib/data/partnerbank"

/**
 * Each study's own picture: the coded recreation its case study opens with.
 * A study's frame (WorkFrame) shows it until the study has real media, so no
 * frame on the site reads "Video to come".
 */

/**
 * Anxiety across the 7-stage journey, peaking exactly where the guardian
 * appears. Colours come from tokens, so it reads on paper, on night and in
 * the ink band. It never draws narrower than 560px (the wrapper scrolls), so
 * 14-unit labels never render under 11px.
 */
export function AnxietyCurve({ fluid = false }: { fluid?: boolean } = {}) {
  const stages = ["Intent", "Browse", "Select", "Confirm", "Verify", "Complete", "Done"]
  const xs = [40, 140, 240, 340, 440, 540, 640]
  const guardian: [number, number][] = [[340, 62], [440, 51], [540, 79]]
  return (
    <svg
      viewBox="0 0 700 200"
      className={fluid ? "h-auto w-full" : "h-auto w-full min-w-[560px]"}
      role="img"
      aria-label="User anxiety across the payment journey, peaking at the three guardian moments: confirm, verify, complete."
    >
      {/* Where Mastercard shows up */}
      <rect x="300" y="30" width="280" height="126" fill="none" stroke="var(--border)" strokeDasharray="3 5" />
      <text x="440" y="20" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="14" fill="var(--accent)">Mastercard shows up</text>

      <line x1="20" y1="156" x2="680" y2="156" stroke="var(--border)" />
      <text x="20" y="48" fontFamily="var(--font-mono)" fontSize="14" fill="var(--text-muted)">Anxiety</text>

      <path
        d="M40 139 C 120 146 180 148 240 134 C 290 118 320 76 340 62 C 380 52 420 48 440 51 C 480 56 510 72 540 79 C 590 106 600 138 660 139"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* The three guardian moments, as the site's square marks */}
      {guardian.map(([x, y]) => (
        <g key={x}>
          <rect x={x - 9} y={y - 9} width="18" height="18" fill="var(--background)" stroke="var(--accent)" strokeWidth="1.5" />
          <rect x={x - 4} y={y - 4} width="8" height="8" fill="var(--accent)" />
        </g>
      ))}

      {stages.map((s, i) => {
        const active = i >= 3 && i <= 5
        return (
          <text
            key={s}
            x={xs[i]}
            y="184"
            textAnchor="middle"
            fontSize="14"
            fontWeight={active ? 600 : 400}
            fill={active ? "var(--accent)" : "var(--text-muted)"}
          >
            {s}
          </text>
        )
      })}
    </svg>
  )
}

// The real storefront accents: the token layer that varies per brand
// (mockup palettes, DESIGN.md §2).
const BRAND = {
  mamaearth: "#00AFEF",
  dermaco: "#217A6E",
  aqualogica: "#0066CC",
} as const

export const HONASA_BRANDS = [
  { name: "Mamaearth", short: "Mamaearth", color: BRAND.mamaearth, label: "#0B1620", radius: "14px", font: "DM Sans", tagline: "Natural · Toxin Free", product: "Vitamin C" },
  { name: "The Derma Co.", short: "Derma Co.", color: BRAND.dermaco, label: "#FFFFFF", radius: "8px", font: "Inter", tagline: "Clinically Tested", product: "AHA · BHA" },
  { name: "Aqualogica", short: "Aqualogica", color: BRAND.aqualogica, label: "#FFFFFF", radius: "12px", font: "Figtree", tagline: "Glow · Hydrate", product: "Glow+ Dew" },
]

/** One product card, configured three ways: the same markup, three token sets. */
export function BrandCards({ tokens = true, row = false }: { tokens?: boolean; row?: boolean } = {}) {
  return (
    <div className={row ? "grid grid-cols-3 gap-x-4" : "grid gap-x-[var(--col-gap)] gap-y-10 md:grid-cols-3"}>
      {HONASA_BRANDS.map((b, i) => (
        <div key={b.name} data-settle style={{ ["--i" as string]: i }}>
          {/* The storefront's own card: someone else's interface. */}
          <div
            data-keep-radius
            className="overflow-hidden border border-[#e4e2dc] bg-white text-[#1a1a1a]"
            style={{ borderRadius: b.radius, fontFamily: "var(--ff-sans), ui-sans-serif, system-ui, sans-serif" }}
          >
            <div className="grid h-36 place-items-center" style={{ background: b.color }}>
              <div className="h-20 w-12 rounded-[6px] bg-white/90" />
            </div>
            <div className="p-4">
              <p className="text-[11px] text-[#6b6862]">{b.tagline}</p>
              <p className="mt-1 text-[15px] font-semibold">{b.product}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-[14px] font-semibold">₹ 549</span>
                {/* The button's text colour clears 4.5:1 on its brand: near-black on
                    Mamaearth's cyan, where white would be 2.5:1. */}
                <span className="px-4 py-2 text-[12px] font-semibold" style={{ background: b.color, color: b.label, borderRadius: b.radius }}>
                  Add to Cart
                </span>
              </div>
            </div>
          </div>
          {tokens && (
          <dl className="mt-4 border-b border-border">
            {[
              ["primary", b.color],
              ["radius", b.radius],
              ["font", b.font],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-t border-border py-2">
                <dt className="ledger-label">{k}</dt>
                <dd className="ledger-label text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
          )}
        </div>
      ))}
    </div>
  )
}

/** How each study's picture sits in a 16:10 frame: the ground behind it and its fit. */
export const STUDY_PICTURES: Record<string, { node: ReactNode; label: string; surface: string; fit: string }> = {
  "white-label-rfp": {
    node: <BankScreen skin={partnerBankSkins[0]} inset={false} />,
    label: "The PartnerBank demo, in the North Bank skin",
    surface: "bg-[#f6f6f4]",
    fit: "mx-auto w-[80%] origin-center scale-125",
  },
  "agent-commerce": {
    node: <AnxietyCurve fluid />,
    label: "Anxiety across the journey, and the three moments Mastercard shows up",
    surface: "bg-background",
    fit: "mx-auto w-[86%]",
  },
  "d2c-platform": {
    node: <BrandCards tokens={false} row />,
    label: "One product card in the three brand token sets",
    surface: "bg-[#f6f6f4]",
    fit: "mx-auto w-[84%]",
  },
  "citizen-safety": {
    node: <DashboardMock />,
    label: "The factory manager dashboard, recreated with illustrative figures",
    surface: "bg-[#f6f6f4]",
    fit: "mx-auto w-[80%] origin-center scale-125",
  },
  "email-builder": {
    node: <EmailAnatomy />,
    label: "An email built from four library blocks",
    surface: "bg-[#eceae6]",
    fit: "mx-auto w-full max-w-[520px] origin-center scale-[0.7]",
  },
}
