"use client"

import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"

const STUDY = /^\/work\/[^/]+\/?$/
/** After the route changes: longer than the slowest page transition (700ms). */
const CLEAR_AFTER = 800
/** If the route never changes (a failed or abandoned navigation). */
const GIVE_UP_AFTER = 5000

/**
 * Marks a navigation into or out of a study as <html data-nav="study">, so
 * globals.css plays the study frame's morph with a quick fade there instead
 * of the ink wipe every other route change gets. Set on the link click (or
 * Back/Forward) before the router starts its view transition, and cleared
 * once the new route has landed and its transition is over, however long
 * the route took to load.
 */
export function NavKind() {
  const pathname = usePathname()
  // The page being left, for Back/Forward (location already shows the next).
  const current = useRef(pathname)
  const timer = useRef<number | undefined>(undefined)

  const clearIn = (ms: number) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => delete document.documentElement.dataset.nav, ms)
  }

  useEffect(() => {
    current.current = pathname
    if (document.documentElement.dataset.nav) clearIn(CLEAR_AFTER)
  }, [pathname])

  useEffect(() => {
    const root = document.documentElement

    const mark = (from: string, to: string) => {
      if (!STUDY.test(from) && !STUDY.test(to)) return
      root.dataset.nav = "study"
      clearIn(GIVE_UP_AFTER)
    }

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null
      if (!link || link.target === "_blank" || link.origin !== location.origin) return
      if (link.pathname === location.pathname) return // a hash or same-page link: no route change
      mark(location.pathname, link.pathname)
    }

    const onPopState = () => mark(current.current, location.pathname)

    document.addEventListener("click", onClick, true)
    window.addEventListener("popstate", onPopState)
    return () => {
      document.removeEventListener("click", onClick, true)
      window.removeEventListener("popstate", onPopState)
      window.clearTimeout(timer.current)
    }
  }, [])

  return null
}
