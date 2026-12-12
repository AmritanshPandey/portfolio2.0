import { devices, expect, test, type Page } from "@playwright/test"

// The Approach band opens and closes on a skyline of letter cells driven by
// scroll (docs/superpowers/specs/2026-12-12-approach-edge-design.md).

type Side = "top" | "bottom"
const strip = (page: Page, side: Side) => page.locator(`#approach [data-ink-edge="${side}"]`)
const progress = async (page: Page, side: Side) => Number(await strip(page, side).getAttribute("data-progress"))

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

/** The share of the strip's canvas pixels close to `rgb`. */
const share = (page: Page, side: Side, rgb: [number, number, number]) =>
  strip(page, side)
    .locator("canvas")
    .evaluate((c: HTMLCanvasElement, rgb) => {
      const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data
      let n = 0
      for (let i = 0; i < d.length; i += 4)
        if (Math.abs(d[i] - rgb[0]) + Math.abs(d[i + 1] - rgb[1]) + Math.abs(d[i + 2] - rgb[2]) < 30) n++
      return n / (d.length / 4)
    }, rgb)

const INK: [number, number, number] = [16, 16, 16]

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
    expect(await share(page, "top", [26, 26, 25])).toBeGreaterThan(0.3)
    expect(await share(page, "top", [16, 16, 16])).toBeGreaterThan(0.1)
  })

  test("hash link lands under the nav", async ({ page }) => {
    await page.goto("/#approach")
    await page.waitForTimeout(400)
    const rule = await page.locator("#approach .rule-ink").first().evaluate((el) => el.getBoundingClientRect().top)
    expect(rule).toBeGreaterThan(64)
    expect(rule).toBeLessThan(900)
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
