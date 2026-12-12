import { devices, expect, test, type Page } from "@playwright/test"

// The Approach band opens and closes on a skyline of letter cells driven by
// scroll (docs/superpowers/specs/2026-12-12-approach-edge-design.md).

type Side = "top" | "bottom"
const strip = (page: Page, side: Side) => page.locator(`#approach [data-ink-edge="${side}"]`)
// NaN until the strip has drawn, so no assertion can pass on an empty canvas.
const progress = async (page: Page, side: Side) => {
  const v = await strip(page, side).getAttribute("data-progress")
  return v === null ? NaN : Number(v)
}

/** Scroll so the band's top (or foot) sits at `fraction` of the viewport's height. */
async function placeEdge(page: Page, side: Side, fraction: number) {
  await page.evaluate(
    ({ side, fraction }) => {
      const s = document.getElementById("approach")!.getBoundingClientRect()
      const line = (side === "top" ? s.top : s.bottom) + scrollY
      scrollTo(0, line - fraction * innerHeight)
    },
    { side, fraction },
  )
  // Two frames: one for the scroll event, one for the draw.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
}

/** The share of the strip's canvas pixels within `tol` (summed) of `rgb`. */
const share = (page: Page, side: Side, rgb: [number, number, number], tol = 30) =>
  strip(page, side)
    .locator("canvas")
    .evaluate((c: HTMLCanvasElement, [rgb, tol]) => {
      const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data
      let n = 0
      for (let i = 0; i < d.length; i += 4)
        if (d[i + 3] > 200 && Math.abs(d[i] - rgb[0]) + Math.abs(d[i + 1] - rgb[1]) + Math.abs(d[i + 2] - rgb[2]) < tol) n++
      return n / (d.length / 4)
    }, [rgb, tol] as const)

const INK: [number, number, number] = [16, 16, 16]
const PAPER: [number, number, number] = [242, 240, 235]
const DARK_INK: [number, number, number] = [26, 26, 25]
const DARK_PAPER: [number, number, number] = [16, 16, 16]

/** The dark colours, told apart from each other and from the light ones. */
async function expectDarkColours(page: Page) {
  expect(await share(page, "top", PAPER, 6)).toBeLessThan(0.01)
  expect(await share(page, "top", DARK_INK, 6)).toBeGreaterThan(0.3)
  expect(await share(page, "top", DARK_PAPER, 6)).toBeGreaterThan(0.1)
}

test.describe("on a desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test("the band opens and closes on strips", async ({ page }) => {
    await page.goto("/")
    for (const side of ["top", "bottom"] as const) {
      await expect(strip(page, side)).toHaveAttribute("aria-hidden", "true")
      const h = await strip(page, side).evaluate((el) => el.getBoundingClientRect().height)
      expect(Math.abs(h - 172.8)).toBeLessThanOrEqual(1)
    }
  })

  test("before the band arrives the top edge is low", async ({ page }) => {
    await page.goto("/")
    await placeEdge(page, "top", 1)
    await expect.poll(() => progress(page, "top")).toBeLessThan(0.1)
    expect(await share(page, "top", PAPER)).toBeGreaterThan(0.85)
    expect(await share(page, "top", INK)).toBeLessThan(0.1)
  })

  test("once it's a third of the way up the edge has risen", async ({ page }) => {
    await page.goto("/")
    await placeEdge(page, "top", 0.33)
    await expect.poll(() => progress(page, "top")).toBe(1)
    const ink = await share(page, "top", INK)
    expect(ink).toBeGreaterThan(0.35)
    expect(ink).toBeLessThan(0.9)
  })

  test("the bottom edge recedes as you leave", async ({ page }) => {
    await page.goto("/")
    await placeEdge(page, "bottom", 1)
    await expect.poll(() => progress(page, "bottom")).toBeLessThan(0.05)
    expect(await share(page, "bottom", INK)).toBeGreaterThan(0.9)
    await placeEdge(page, "bottom", 0.4)
    await expect.poll(() => progress(page, "bottom")).toBe(1)
    expect(await share(page, "bottom", INK)).toBeLessThan(0.75)
  })

  test("scrolling back reverses exactly", async ({ page }) => {
    await page.goto("/")
    await placeEdge(page, "top", 0.7)
    await expect.poll(() => progress(page, "top")).toBeGreaterThan(0.3)
    const p = await progress(page, "top")
    const ink = await share(page, "top", INK)
    await placeEdge(page, "top", 0.1)
    await expect.poll(() => progress(page, "top")).toBe(1)
    await placeEdge(page, "top", 0.7)
    await expect.poll(() => progress(page, "top")).toBe(p)
    expect(await share(page, "top", INK)).toBeCloseTo(ink, 3)
  })

  test("dark theme draws the band's dark ink on the page's dark paper", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("theme", "dark"))
    await page.goto("/")
    await expect(page.locator("html")).toHaveClass(/\bdark\b/)
    await placeEdge(page, "top", 0.33)
    await expect.poll(() => progress(page, "top")).toBe(1)
    await expectDarkColours(page)
  })

  test("switching theme on screen redraws in the new colours", async ({ page }) => {
    await page.goto("/")
    await placeEdge(page, "top", 0.33)
    await expect.poll(() => progress(page, "top")).toBe(1)
    expect(await share(page, "top", PAPER, 6)).toBeGreaterThan(0.2)
    await page.getByRole("button", { name: /switch to dark/i }).first().click()
    await expect(page.locator("html")).toHaveClass(/\bdark\b/)
    await expect.poll(() => share(page, "top", PAPER, 6)).toBeLessThan(0.01)
    await expectDarkColours(page)
  })

  test("a resize never paints an empty strip", async ({ page }) => {
    await page.goto("/")
    await placeEdge(page, "top", 0.6)
    await expect.poll(() => progress(page, "top")).toBeGreaterThan(0)
    // Registered after the component's observer, so it reads the canvas as
    // the frame that follows the resize would paint it.
    await page.evaluate(() => {
      const strip = document.querySelector('#approach [data-ink-edge="top"]')!
      const c = strip.querySelector("canvas")!
      const w = window as unknown as { blank: number }
      w.blank = 0
      new ResizeObserver(() => {
        if (c.getContext("2d")!.getImageData(0, 0, 1, 1).data[3] === 0) w.blank++
      }).observe(strip)
    })
    for (const width of [1300, 1100, 900]) {
      await page.setViewportSize({ width, height: 900 })
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    }
    expect(await page.evaluate(() => (window as unknown as { blank: number }).blank)).toBe(0)
  })

  test("the strips sit inside the band, clear of its neighbours", async ({ page }) => {
    await page.goto("/")
    const box = (sel: string) => page.locator(sel).first().evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { top: r.top + scrollY, bottom: r.bottom + scrollY }
    })
    const band = await box("#approach")
    const top = await box('#approach [data-ink-edge="top"]')
    const foot = await box('#approach [data-ink-edge="bottom"]')
    const before = await box("#explorations")
    const after = await box("#insights")
    expect(Math.abs(top.top - band.top)).toBeLessThan(1)
    expect(Math.abs(foot.bottom - band.bottom)).toBeLessThan(1)
    expect(before.bottom).toBeLessThanOrEqual(top.top + 1)
    expect(after.top).toBeGreaterThanOrEqual(foot.bottom - 1)
  })

  test("hash link lands on the strip, under the nav", async ({ page }) => {
    await page.goto("/#approach")
    await expect.poll(() => progress(page, "top")).toBe(1)
    const top = await strip(page, "top").evaluate((el) => el.getBoundingClientRect().top)
    expect(top).toBeGreaterThan(40)
    expect(top).toBeLessThan(140)
  })
})

test.describe("with reduced motion", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test("each edge holds a finished frame", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/")
    await expect.poll(() => progress(page, "top")).toBe(1)
    await expect.poll(() => progress(page, "bottom")).toBe(0.5)
    await placeEdge(page, "top", 1)
    expect(await progress(page, "top")).toBe(1)
  })
})

test.describe("on a phone", () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["iPhone 13"]
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test("the strip uses 12px cells and nothing runs off the screen", async ({ page }) => {
    await page.goto("/")
    await placeEdge(page, "top", 0.5)
    await expect(strip(page, "top")).toHaveAttribute("data-cell", "12")
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  })
})
