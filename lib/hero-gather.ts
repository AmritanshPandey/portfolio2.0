/**
 * The hero statement gathers as the hero scrolls away: each line narrows on
 * Archivo's width axis, the first line leading (hero-gather.tsx writes it).
 */
export const GATHER = {
  /** Width at the top: the statement's own setting (globals.css). */
  from: 112,
  /** Width once gathered. */
  to: 76,
  /** How much later in progress each next line starts. */
  stagger: 0.1,
} as const

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/**
 * 0 at the top of the page, 1 once `distance` has been scrolled: the scroll
 * at which the statement's last line passes under the nav, so the whole
 * gather happens in view.
 */
export function gatherProgress(scrolled: number, distance: number): number {
  if (distance <= 0) return 1
  return clamp(scrolled / distance, 0, 1)
}

/** A line's width at a progress: eased out, line n starting n × stagger later. */
export function lineWidth(progress: number, line: number): number {
  const start = line * GATHER.stagger
  const t = clamp((progress - start) / (1 - start), 0, 1)
  const eased = 1 - (1 - t) ** 2
  return Math.round((GATHER.from + (GATHER.to - GATHER.from) * eased) * 10) / 10
}
