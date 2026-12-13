import { expect, test, type Page } from "@playwright/test"

// The hero statement keeps its set width and size as you scroll: no gather,
// no shrink.

const lines = (page: Page) =>
  page.$$eval("#hero .hero-statement > [data-hero-line]", (ls) =>
    ls.map((l) => {
      const cs = getComputedStyle(l)
      return `${cs.fontVariationSettings}|${cs.fontSize}`
    }),
  )

test.use({ viewport: { width: 1440, height: 900 } })

test("the hero statement holds its width and size while scrolling", async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.setItem("ap:intro", "1"); sessionStorage.setItem("ap:intro", "1") } catch {}
  })
  await page.goto("/")
  const top = await lines(page)
  expect(top.length).toBeGreaterThan(0)
  for (const y of [200, 400, 600]) {
    await page.evaluate((y) => scrollTo(0, y), y)
    await page.waitForTimeout(250)
    expect(await lines(page)).toEqual(top)
  }
})
