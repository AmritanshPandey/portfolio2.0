import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "PlanR, a planner that learns when you follow through",
  description:
    "A planner I designed and built. Rules read your record and decide; Apple's on-device model helps with the words; nothing in your week changes until you tap.",
  // Hidden until its open facts are filled in: unlinked from the home page,
  // the study index and the sitemap, and kept out of search indexes.
  robots: { index: false, follow: false },
}

export default function PlanrLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
