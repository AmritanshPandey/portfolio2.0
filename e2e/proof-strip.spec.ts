import { expect, test } from "@playwright/test"

// The proof strip: four outcomes straight after the hero, each leading to
// its case study (facts in lib/data/proof.ts, checked in lib/proof.test.mjs).

test("four outcomes sit between the hero and the work, each linking to its study", async ({ page }) => {
  await page.goto("/")
  const order = await page.evaluate(() =>
    ["#hero", "#proof", "#work"].map((s) => document.querySelector(s)!.getBoundingClientRect().top),
  )
  expect(order[0]).toBeLessThan(order[1])
  expect(order[1]).toBeLessThan(order[2])
  const links = page.locator("#proof li a")
  await expect(links).toHaveCount(4)
  const hrefs = await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")))
  expect(hrefs).toEqual(["/work/white-label-rfp", "/work/d2c-platform", "/work/citizen-safety", "/work/email-builder"])
  await expect(page.locator("#proof")).toContainText("Shipped at Mastercard, Honasa and DROR Labs (later Lythouse)")
})

test("the four figures share one line on a desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  const tops = await page.locator("#proof .proof-figure").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)))
  expect(new Set(tops).size).toBe(1)
})

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test("two by two, each figure on one line, nothing to scroll sideways", async ({ page }) => {
    await page.goto("/")
    const figs = await page.locator("#proof .proof-figure").evaluateAll((els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect()
        return { top: Math.round(r.top), h: r.height, size: parseFloat(getComputedStyle(e).fontSize), right: r.right, cell: e.parentElement!.getBoundingClientRect().right }
      }),
    )
    expect(new Set(figs.map((f) => f.top)).size).toBe(2)
    for (const f of figs) {
      expect(f.h).toBeLessThan(f.size * 1.3)
      expect(f.right).toBeLessThanOrEqual(f.cell + 1)
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
})
