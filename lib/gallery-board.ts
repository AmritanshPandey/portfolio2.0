/**
 * The gallery board's pan maths. The pan is the board's offset inside its
 * frame: 0 at the board's top-left, negative as you drag towards its far
 * edges. Pure, so it can be tested.
 */

type Size = { w: number; h: number }

const axis = (v: number, frame: number, board: number) =>
  board <= frame ? (frame - board) / 2 : Math.min(0, Math.max(frame - board, v))

/** Keep the board covering the frame; centre it on an axis where it's smaller. */
export function clampPan(x: number, y: number, frame: Size, board: Size): { x: number; y: number } {
  return { x: axis(x, frame.w, board.w), y: axis(y, frame.h, board.h) }
}

/** The pan that puts the board's middle at the frame's middle. */
export function centredPan(frame: Size, board: Size): { x: number; y: number } {
  return clampPan((frame.w - board.w) / 2, (frame.h - board.h) / 2, frame, board)
}

const FRICTION = 0.92
const REST = 0.05

/** The next frame's velocity during the momentum glide (px per 16ms frame). */
export function glide(v: number): number {
  const next = v * FRICTION
  return Math.abs(next) < REST ? 0 : next
}

/** Past 6px of travel a press is a drag, and its release opens nothing. */
export function isDrag(dx: number, dy: number): boolean {
  return Math.hypot(dx, dy) > 6
}
