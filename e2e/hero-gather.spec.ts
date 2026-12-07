import { expect, test, type Page } from "@playwright/test"

// The hero statement gathers as the hero scrolls away: each line narrows on
// the width axis (112 → 76), the first leading. Desktop pointer only;
// still under reduced motion. (hero-gather.tsx, lib/hero-gather.ts)

const widths = (page: Page) =>
  page.$$eval("#hero .hero-statement > [data-hero-line]", (lines) =>
    lines.map((l) => Number(/"wdth"\s+([\d.]+)/.exec(getComputedStyle(l).fontVariationSettings)?.[1])),
  )
// The gather runs from the top of the page until the statement's last line
// has passed under the nav; shares below are of that distance.
const gatherDistance = (page: Page) =>
  page.$eval("#hero .hero-statement", (s) => {
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 64
    return s.getBoundingClientRect().bottom + scrollY - nav
  })
const statementHeight = (page: Page) => page.$eval("#hero .hero-statement", (h) => h.getBoundingClientRect().height)
const scrollToShare = async (page: Page, share: number) => {
  const d = await gatherDistance(page)
  await page.evaluate((y) => scrollTo(0, y), Math.round(d * share))
  await page.waitForTimeout(300)
}

test.beforeEach(async ({ page }) => {
  // A full battery: a low one holds ambient motion still (motion-budget.ts).
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "getBattery", {
      value: async () => ({ charging: true, level: 1, addEventListener() {}, removeEventListener() {} }),
    })
  })
})

test.describe("on a desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test("the statement is wide at the top, gathers partway, and is narrow past the end", async ({ page }) => {
    await page.goto("/")
    await page.waitForTimeout(800)
    expect(await widths(page)).toEqual([112, 112, 112])
    const tall = await statementHeight(page)

    await scrollToShare(page, 0.35)
    const mid = await widths(page)
    expect(mid[0]).toBeLessThan(112)
    expect(mid[0]).toBeGreaterThan(76)
    expect(mid[0]).toBeLessThanOrEqual(mid[2])

    await scrollToShare(page, 1.2)
    for (const w of await widths(page)) expect(w).toBeLessThanOrEqual(76.5)
    // Only the letterforms narrow: the heading keeps its height.
    expect(Math.abs((await statementHeight(page)) - tall)).toBeLessThan(0.5)

    await scrollToShare(page, 0)
    expect(await widths(page)).toEqual([112, 112, 112])
  })

  test("leaving the hero entirely and jumping back to the top leaves it wide", async ({ page }) => {
    await page.goto("/")
    await page.waitForTimeout(800)
    await page.evaluate(() => {
      const hero = document.getElementById("hero")!
      scrollTo(0, hero.offsetTop + hero.offsetHeight + 200)
    })
    await page.waitForTimeout(400)
    expect(await page.$eval("#hero", (h) => h.getBoundingClientRect().bottom < 0)).toBe(true)
    await page.evaluate(() => scrollTo(0, 0))
    await page.waitForTimeout(400)
    expect(await widths(page)).toEqual([112, 112, 112])
  })

  // A reload always starts at the top (the site restores scroll by hand);
  // arriving partway down is a link to a section below the hero.
  test("arriving partway down sets the width for where the page is", async ({ page }) => {
    await page.goto("/#work")
    await page.waitForTimeout(1500)
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0)
    for (const w of await widths(page)) expect(w).toBeLessThanOrEqual(76.5)
  })

  test("narrowing the window below tablet hands the lines back to the phone width", async ({ page }) => {
    await page.goto("/")
    await page.waitForTimeout(800)
    await scrollToShare(page, 0.5)
    // The gather is live before the window narrows.
    expect((await widths(page))[0]).toBeLessThan(112)
    await page.setViewportSize({ width: 700, height: 900 })
    await page.waitForTimeout(400)
    expect(await widths(page)).toEqual([88, 88, 88])
  })
})

test.describe("with reduced motion", () => {
  test.use({ viewport: { width: 1440, height: 900 } })
  test("the statement holds its width", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/")
    await page.waitForTimeout(800)
    await scrollToShare(page, 0.5)
    expect(await widths(page)).toEqual([112, 112, 112])
  })
})

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } })
  test("the statement holds the phone width", async ({ page }) => {
    await page.goto("/")
    await page.waitForTimeout(800)
    await scrollToShare(page, 0.5)
    expect(await widths(page)).toEqual([88, 88, 88])
  })
})
