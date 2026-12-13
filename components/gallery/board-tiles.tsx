import type { ReactNode } from "react"
import { BankScreen } from "@/components/case-study/cs-brand-skin-compare"
import { DashboardMock, SosSketch } from "@/components/study/dror-visuals"
import { BuilderShift, OutlookTable } from "@/components/study/email-visuals"
import { partnerBankSkins } from "@/lib/data/partnerbank"
import { SHOTS, type Shot } from "./shots"

/**
 * What lies on the interface board: the gallery's five real pictures, and
 * six coded screens the case studies already draw. Nothing here is new work
 * or new copy; the coded screens' words are the studies' own captions.
 * Three pictures are captures of coded screens (the North Bank skin, the
 * Honasa brand cards, the email anatomy), so those screens aren't repeated.
 */

export type PictureTile = Shot & { kind: "picture"; id: string }

export type CodedTile = {
  kind: "coded"
  id: string
  title: string
  category: Shot["category"]
  format: Shot["format"]
  description: string
  study: string
  studyHref: string
  node: ReactNode
  /** The width the screen is laid out at; the tile scales it to fit. */
  plate: number
  /** The ground behind the screen. */
  ground: string
}

export type BoardTile = PictureTile | CodedTile

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")

const picture = (title: string): PictureTile => {
  const shot = SHOTS.find((s) => s.title === title)
  if (!shot) throw new Error(`No gallery shot called ${title}`)
  return { ...shot, kind: "picture", id: slug(title) }
}

const skin = (i: number): CodedTile => {
  const s = partnerBankSkins[i]
  return {
    kind: "coded",
    id: `skin-${s.id}`,
    title: `${s.bank} skin`,
    category: "Systems",
    format: "System",
    description: `The PartnerBank demo, in the ${s.bank} skin`,
    study: "PartnerBank",
    studyHref: "/work/white-label-rfp",
    node: <BankScreen skin={s} inset={false} />,
    plate: 560,
    ground: "bg-[#f6f6f4]",
  }
}

const CODED = {
  heritage: skin(1),
  verde: skin(2),
  dashboard: {
    kind: "coded",
    id: "factory-dashboard",
    title: "Factory manager dashboard",
    category: "Web App",
    format: "Desktop",
    description: "The factory manager dashboard, recreated with illustrative figures",
    study: "Dror",
    studyHref: "/work/citizen-safety",
    node: <DashboardMock />,
    plate: 760,
    ground: "bg-[#f6f6f4]",
  },
  sos: {
    kind: "coded",
    id: "sos-sketch",
    title: "SOS screen",
    category: "Mobile",
    format: "Mobile",
    description: "A coded sketch of the V1 idea, not the shipped screen.",
    study: "Dror",
    studyHref: "/work/citizen-safety",
    node: <SosSketch />,
    plate: 360,
    ground: "bg-[#eceae6]",
  },
  shift: {
    kind: "coded",
    id: "builder-shift",
    title: "From HTML to blocks",
    category: "Web App",
    format: "Desktop",
    description: "The barrier wasn't capability. It was confidence.",
    study: "Mastercard Email Builder",
    studyHref: "/work/email-builder",
    node: <BuilderShift />,
    plate: 920,
    ground: "bg-background",
  },
  outlook: {
    kind: "coded",
    id: "outlook-table",
    title: "What Outlook allowed",
    category: "Web App",
    format: "Desktop",
    description: "Six times the modern answer lost to the one that renders everywhere.",
    study: "Mastercard Email Builder",
    studyHref: "/work/email-builder",
    node: <OutlookTable />,
    plate: 720,
    ground: "bg-background",
  },
} satisfies Record<string, CodedTile>

export type BoardColumn = { width: number; offset: number; tiles: BoardTile[] }

/** Five loose columns, each starting at its own height. Read left to right, top to bottom. */
export const BOARD_COLUMNS: BoardColumn[] = [
  { width: 400, offset: 140, tiles: [picture("Commerce Operations Hub"), CODED.heritage] },
  { width: 300, offset: 0, tiles: [CODED.sos] },
  { width: 560, offset: 220, tiles: [picture("PartnerBank Demo Builder"), CODED.outlook, CODED.shift] },
  { width: 360, offset: 60, tiles: [picture("Execution Planning System"), CODED.verde] },
  { width: 480, offset: 180, tiles: [picture("Fintech AI Interface System"), CODED.dashboard, picture("Design Tokens Workspace")] },
]
