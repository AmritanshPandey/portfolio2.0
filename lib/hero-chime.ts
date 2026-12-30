/**
 * The hero's click melodies. Each click on the dot field plays the next note
 * of a ten-note tune; after ten clicks the next tune starts, and after the
 * last tune the first comes round again. Every note is in D major pentatonic,
 * the rules' own scale, so a click can sound with any pluck and never clash.
 */

const A3 = 220.0
const B3 = 246.94
const D4 = 293.66
const E4 = 329.63
const FS4 = 369.99
const A4 = 440.0
const B4 = 493.88
const D5 = 587.33

export const TUNE_LENGTH = 10

// Three slow phrases, each coming to rest on a low note so the tenth click
// sounds like an ending. No tune starts on the note the one before ends on.
export const TUNES: number[][] = [
  [D4, FS4, A4, B4, A4, FS4, E4, D4, E4, A3],
  [B3, D4, E4, FS4, A4, D5, B4, A4, FS4, D4],
  [FS4, E4, D4, B3, A3, B3, D4, E4, FS4, A3],
]

/** The frequency the `n`-th click (from 0) plays. */
export function chimeFreq(n: number): number {
  const i = Math.max(0, Math.floor(n))
  const tune = TUNES[Math.floor(i / TUNE_LENGTH) % TUNES.length]
  return tune[i % TUNE_LENGTH]
}

/** The scale every chime note is drawn from. */
export const SCALE = [A3, B3, D4, E4, FS4, A4, B4, D5]
