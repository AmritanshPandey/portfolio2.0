"use client"

import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"

const STUDY = /^\/work\/[^/]+\/?$/
/** Longer than the slowest page transition (globals.css: 700ms ceiling). */
const CLEAR_AFTER = 800

/**
 * Marks a navigation into or out of a study as <html data-nav="study">, so
 * globals.css plays the study frame's morph with a quick fade there instead
 * of the ink wipe every other route change gets. Set on the link click (or
 * Back/Forward) before the router starts its view transition, and cleared
 * once that is over; a new navigation restarts the clock.
 */
export function NavKind() {
  const pathname = usePathname()
  // The page being left, for Back/Forward (location already shows the next).
  const current = useRef(pathname)
  useEffect(() => {
    current.current = pathname
  }, [pathname])

  useEffect(() => {
    const root = document.documentElement
    let timer: number | undefined

    const mark = (from: string, to: string) => {
      if (!STUDY.test(from) && !STUDY.test(to)) return
      root.dataset.nav = "study"
      window.clearTimeout(timer)
      timer = window.setTimeout(() => delete root.dataset.nav, CLEAR_AFTER)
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
      window.clearTimeout(timer)
    }
  }, [])

  return null
}
