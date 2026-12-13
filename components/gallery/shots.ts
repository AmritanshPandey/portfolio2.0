/** The gallery's real pictures. */

export type ShotCategory = "All" | "Web App" | "Systems" | "Mobile"

export type Shot = {
  title: string
  category: Exclude<ShotCategory, "All">
  description: string
  image: string
  href: string
  format: "Desktop" | "Mobile" | "System"
  year: string
  tags: string[]
  featured?: boolean
  /** No real screens yet: kept here, left out of the board. */
  hidden?: boolean
}

export const CATEGORIES: ShotCategory[] = ["All", "Web App", "Systems", "Mobile"]

const ALL_SHOTS: Shot[] = [
  {
    title: "PartnerBank Demo Builder",
    category: "Systems",
    description: "A configurable demo surface for assembling bank narratives without rebuilds.",
    image: "/assets/images/gallery/partnerbank.webp",
    href: "/work/white-label-rfp",
    format: "System",
    year: "2025",
    tags: ["RFP", "Config", "Scale"],
    featured: true,
  },
  {
    title: "Commerce Operations Hub",
    category: "Web App",
    description: "Shared catalog, campaign, checkout, and reporting patterns for D2C teams.",
    image: "/assets/images/gallery/honasa.webp",
    href: "/work/d2c-platform",
    format: "Desktop",
    year: "2024",
    tags: ["Commerce", "Ops", "Checkout"],
  },
  {
    title: "Fintech AI Interface System",
    category: "Systems",
    description: "Finance surfaces for classification, review queues, metrics, and risk decisions.",
    image: "/assets/images/gallery/fintech-system.webp",
    href: "/systems/fintech-ai-interface",
    format: "System",
    year: "2026",
    tags: ["Fintech", "AI", "Components"],
  },
  {
    title: "Sneaker Commerce Drop",
    category: "Mobile",
    description: "A high-intent shopping flow with discovery, drops, and purchase confidence cues.",
    image: "/assets/images/work/sneaker-commerce.jpg",
    href: "/explorations/sneakers-commerce",
    format: "Mobile",
    year: "2024",
    tags: ["Retail", "Drops", "Mobile"],
    hidden: true,
  },
  {
    title: "Weather Skincare Planner",
    category: "Mobile",
    description: "A daily routine interface that adapts recommendations to weather and skin context.",
    image: "/assets/images/work/skincare-planner.jpg",
    href: "/explorations/weather-skincare",
    format: "Mobile",
    year: "2024",
    tags: ["Wellness", "Routine", "Forecast"],
    hidden: true,
  },
  {
    title: "Execution Planning System",
    category: "Web App",
    description: "Goal, week, and review loops shaped into one execution workspace.",
    image: "/assets/images/gallery/planr.webp",
    href: "/explorations/personal-execution-system",
    format: "Desktop",
    year: "2025",
    tags: ["Planning", "Goals", "Review"],
  },
  {
    title: "Design Tokens Workspace",
    category: "Systems",
    description: "Token, component, and template foundations for repeatable production.",
    image: "/assets/images/gallery/email-builder.webp",
    href: "/work/email-builder",
    format: "System",
    year: "2024",
    tags: ["Tokens", "Templates", "Email"],
  },
]

export const SHOTS = ALL_SHOTS.filter((shot) => !shot.hidden)
