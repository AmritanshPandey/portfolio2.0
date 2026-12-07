import { expect, test, type Page } from "@playwright/test"

// Selected work as a deck (components/sections/work/work-gallery.tsx): cards
// pin and stack by CSS; on a desktop pointer the covered card also eases back
// (work-deck-motion.tsx). Loading "/" starts no page cross-fade: motion.spec.ts.

const cards = (page: Page) => page.locator("[data-work-deck] [data-deck-card]")

/** Scroll so the second card has pinned over the first. */
async function coverFirst(page: Page) {
  const at = await page.evaluate(() => {
    const mark = document.querySelectorAll<HTMLElement>("[data-work-deck] [data-deck-mark]")[1]
    return mark.getBoundingClientRect().top + window.scrollY
  })
  // Through the range by small steps, as a reader would, then past it.
  for (const y of [at - 900, at - 600, at - 300, at]) {
    await page.evaluate((y) => window.scrollTo(0, y), y)
    await page.waitForTimeout(120)
  }
  await page.waitForTimeout(400)
}

test.describe("on a desktop pointer", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test("every study is a card, pinned, a little lower than the last", async ({ page }) => {
    await page.goto("/")
    await expect(cards(page)).toHaveCount(5)
    const tops = await cards(page).evaluateAll((els) =>
      els.map((el) => [getComputedStyle(el).position, parseFloat(getComputedStyle(el).top)] as const),
    )
    for (const [position] of tops) expect(position).toBe("sticky")
    for (let i = 1; i < tops.length; i++) expect(tops[i][1]).toBeGreaterThan(tops[i - 1][1])
  })

  test("a card eases back and darkens as the next covers it", async ({ page }) => {
    await page.goto("/")
    await page.waitForTimeout(1200)
    await coverFirst(page)
    const first = cards(page).first()
    const scale = await first.locator("[data-deck-scale]").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)
    const shade = await first.locator("[data-deck-shade]").evaluate((el) => Number(getComputedStyle(el).opacity))
    expect(scale).toBeLessThan(0.95)
    expect(shade).toBeGreaterThan(0)
    // The card on top is further forward (the third may already be nearing it).
    const top = await cards(page).nth(1).locator("[data-deck-scale]").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)
    expect(top).toBeGreaterThan(scale)
  })

  test("a study with no media shows its own coded picture, and keeps its link and morph", async ({ page }) => {
    await page.goto("/")
    const first = cards(page).first()
    await expect(first.locator("[data-work-picture]")).toHaveCount(1)
    await expect(page.locator("[data-work-placeholder]")).toHaveCount(0)
    // The picture is scaled to the frame, not cut off by it. Layout widths, so
    // the deck's own draw-in zoom (work-deck-motion.tsx) is left out.
    const fit = await first.locator("[data-work-frame] .study-picture").evaluate((el) => {
      const frame = (el.closest("[data-work-frame]") as HTMLElement).offsetWidth
      const scale = Number(getComputedStyle(el).scale)
      return { picture: Math.round((el as HTMLElement).offsetWidth * scale), frame, scale }
    })
    expect(fit.picture, JSON.stringify(fit)).toBeLessThanOrEqual(fit.frame * 1.02)
    await expect(first.locator("a")).toHaveAttribute("href", "/work/white-label-rfp")
    await expect(first.locator("[data-work-frame='white-label-rfp']")).toHaveCount(1)
  })
})

test("with reduced motion the deck still stacks, but nothing eases back", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  await page.waitForTimeout(1200)
  await coverFirst(page)
  const first = cards(page).first()
  expect(await first.evaluate((el) => getComputedStyle(el).position)).toBe("sticky")
  expect(await first.locator("[data-deck-scale]").evaluate((el) => getComputedStyle(el).transform)).toBe("none")
  for (const card of await cards(page).all()) await expect(card.locator("a")).toHaveCount(1)
})

test("on a phone the cards are a plain column", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/")
  await expect(cards(page)).toHaveCount(5)
  const positions = await cards(page).evaluateAll((els) => els.map((el) => getComputedStyle(el).position))
  expect(new Set(positions)).toEqual(new Set(["static"]))
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})
