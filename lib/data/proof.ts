// The proof strip under the hero: four outcomes, each a figure from one case
// study's own summary in lib/data/work.ts. `source` is the exact wording in
// that study's outcome or problem the figure comes from; lib/proof.test.mjs
// fails if it ever stops matching. Don't add a figure the study doesn't state,
// and nothing from Agent Pay beyond what docs/redesign/DECISIONS.md (D3)
// clears, which has no number.

export interface ProofItem {
  /** The case study, as in work.ts (`/work/<slug>`). */
  slug: string
  /** Set large. */
  figure: string
  /** What the figure counts, read straight after it. */
  label: string
  /** The study's own words the figure rests on. */
  source: string
}

export const proofItems: ProofItem[] = [
  {
    slug: "white-label-rfp",
    figure: "3 days",
    label: "to build a demo for each new bank, down from about 10",
    source: "about 10 days to about 3",
  },
  {
    slug: "d2c-platform",
    figure: "8 weeks",
    label: "to ship three brand storefronts on one shared system",
    source: "in eight weeks",
  },
  {
    slug: "citizen-safety",
    figure: "₹1.98Cr",
    label: "lifetime revenue from a B2B pivot shipped in six weeks",
    source: "₹1.98Cr lifetime revenue",
  },
  {
    slug: "email-builder",
    figure: "50+",
    label: "Outlook-safe components in an email builder adopted Mastercard-wide",
    source: "50+ Outlook-safe components",
  },
]

/** Where the work was done, named in the studies' own bylines. */
export const proofPlaces = ["Mastercard", "Honasa", "DROR Labs (later Lythouse)"]
