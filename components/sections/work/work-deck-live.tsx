"use client"

import { useAmbientMode } from "@/hooks/use-ambient-still"
import { lazyClient } from "@/components/shared/lazy-client"

// Framer Motion reaches the home page only here, and only when this mounts:
// lazyClient, never next/dynamic (see lazy-client.tsx).
const WorkDeckMotion = lazyClient(() => import("./work-deck-motion").then((m) => m.WorkDeckMotion))

/** The deck's motion, on desktop pointers that can afford it. Phones, iPads,
 *  low battery and reduced motion keep the plain sticky stack. */
export function WorkDeckLive() {
  return useAmbientMode("desktop") === "live" ? <WorkDeckMotion /> : null
}
