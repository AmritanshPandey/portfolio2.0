/** Pacing for hand-written animation loops. */

const FRAME_60 = 1000 / 60
// A longer gap than this is a stall, not a slow frame.
const MAX_GAP = 100

/**
 * How much of the remaining distance to cover this frame, for a follower that
 * covers `share` of it per 60Hz frame. A late frame covers what the missed
 * frames would have, so a busy page never leaves the follower further behind.
 * Faster screens keep the full share per frame.
 */
export function follow(share: number, dt: number) {
  return 1 - Math.pow(1 - share, Math.max(1, Math.min(dt, MAX_GAP) / FRAME_60))
}

/**
 * How many screen frames to spread one picture's work over, when it is redrawn
 * `fps` times a second and screen frames come every `frameMs`.
 */
export function slicesPerPass(fps: number, frameMs: number) {
  return Math.max(1, Math.round(1000 / fps / frameMs))
}
