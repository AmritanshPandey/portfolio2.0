import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Agent Pay, Mastercard's Role in AI-led Payments",
  description:
    "When AI pays autonomously, where does trust live? The UX research toolkit, the multi-sensory trust framework, and a working React demo. The silent guardian became Mastercard's direction for agentic commerce.",
  // Kept out of search indexes. Only the facts cleared in
  // docs/redesign/DECISIONS.md (D3) appear on this page or in its preview.
  robots: { index: false, follow: false },
}

export default function AgentCommerceLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
