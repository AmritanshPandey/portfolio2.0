"use client"

import { useEffect, useRef } from "react"

/**
 * The first-visit intro: the page-wipe's ink, played once on arrival. The
 * head script in app/layout.tsx decides before first paint whether it plays
 * (html.intro); globals.css does all the motion. This only turns a click,
 * key or wheel into a skip, and clears the class once the ink has lifted, so
 * coming back to the home page later in the visit plays nothing.
 *
 * It sits in the layout, outside <main>: main's transform would pin a fixed
 * layer to the page instead of the screen.
 */
export function FirstVisitIntro() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = document.documentElement
    const el = ref.current
    if (!el || !root.classList.contains("intro")) return

    const done = () => {
      root.classList.remove("intro", "intro-skip")
      off()
    }
    const skip = () => root.classList.add("intro-skip")
    const onEnd = (e: AnimationEvent) => {
      if (e.target === el && e.animationName.startsWith("intro-lift")) done()
    }
    // If animations never run (a tab opened in the background), don't leave the ink up.
    const failsafe = window.setTimeout(done, 4000)

    function off() {
      window.clearTimeout(failsafe)
      window.removeEventListener("pointerdown", skip)
      window.removeEventListener("keydown", skip)
      window.removeEventListener("wheel", skip)
      el?.removeEventListener("animationend", onEnd)
    }

    window.addEventListener("pointerdown", skip)
    window.addEventListener("keydown", skip)
    window.addEventListener("wheel", skip, { passive: true })
    el.addEventListener("animationend", onEnd)
    return off
  }, [])

  return (
    <div ref={ref} data-intro aria-hidden="true" className="first-intro">
      <p className="first-intro-name">Amritansh Pandey</p>
      <p className="first-intro-role">Senior UX Designer</p>
    </div>
  )
}
