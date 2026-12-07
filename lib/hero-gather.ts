/**
 * The hero statement gathers as the hero scrolls away: each line narrows on
 * Archivo's width axis, the first line leading (hero-gather.tsx writes it).
 */
export const GATHER = {
  /** Width at the top: the statement's own setting (globals.css). */
  from: 112,
  /** Width once gathered. */
  to: 76,
  /** Share of the hero's height scrolled out of view at full gather. */
  reach: 0.6,
  /** How much later in progress each next line starts. */
  stagger: 0.1,
} as const

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** 0 with the hero's top at the screen's top, 1 once `reach` of it is gone. */
export function gatherProgress(heroTop: number, heroHeight: number): number {
  if (heroHeight <= 0) return 0
  return clamp(-heroTop / (heroHeight * GATHER.reach), 0, 1)
}

/** A line's width at a progress: eased out, line n starting n × stagger later. */
export function lineWidth(progress: number, line: number): number {
  const start = line * GATHER.stagger
  const t = clamp((progress - start) / (1 - start), 0, 1)
  const eased = 1 - (1 - t) ** 2
  return Math.round((GATHER.from + (GATHER.to - GATHER.from) * eased) * 10) / 10
}
