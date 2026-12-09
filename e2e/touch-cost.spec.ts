import { devices, expect, test } from "@playwright/test"

// What a phone doesn't pay for (app/globals.css): frosted glass is paper on
// touch screens, and the custom cursor's fixed, blended layers aren't drawn.
// A desktop pointer keeps both.

const backdrop = (el: Element) => {
  const cs = getComputedStyle(el)
  return cs.backdropFilter || cs.getPropertyValue("-webkit-backdrop-filter") || "none"
}

test.describe("on a touch phone", () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["iPhone 13"]
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test("the glass is paper and the cursor layers are gone", async ({ page }) => {
    await page.goto("/")
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true)
    const glass = await page.locator(".glass").first().evaluate(backdrop)
    expect(glass).toBe("none")
    const plate = await page.locator(".glass-plate").first().evaluate(backdrop)
    expect(plate).toBe("none")
    expect(await page.locator("[data-cursor-layers]").evaluate((el) => getComputedStyle(el).display)).toBe("none")
  })

  // The closed menu is only invisible, so its links count as on screen; it
  // used to prefetch the Gallery and Lab (and their scripts) on every load.
  test("the closed menu prefetches nothing; opening it does", async ({ page }) => {
    const prefetched = new Set<string>()
    page.on("request", (r) => {
      const path = new URL(r.url()).pathname
      if (r.headers()["next-router-prefetch"] && path !== "/") prefetched.add(path)
    })
    await page.goto("/")
    await page.waitForLoadState("load")
    await page.waitForTimeout(1500)
    expect([...prefetched]).toEqual([])

    await page.getByRole("button", { name: "Open navigation menu" }).click()
    await expect.poll(() => [...prefetched].sort(), { timeout: 5000 }).toEqual(["/gallery", "/playground"])
  })

  test("the portrait is fetched first", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator('#hero img[alt="Amritansh Pandey"]')).toHaveAttribute("fetchpriority", "high")
  })
})

test("on a desktop pointer the glass still blurs and the cursor is drawn", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  expect(await page.locator(".glass").first().evaluate(backdrop)).toContain("blur(")
  expect(await page.locator("[data-cursor-layers]").evaluate((el) => getComputedStyle(el).display)).toBe("contents")
})
