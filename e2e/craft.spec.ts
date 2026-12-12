import { devices, expect, test, type Locator, type Page } from "@playwright/test"

// The craft pass (docs/superpowers/specs/2026-12-12-craft-pass-design.md):
// every link answers a hover, nothing runs off a phone, and controls are
// big enough to tap.

const STUDY = "/work/email-builder"

const colour = (l: Locator) => l.evaluate((el) => getComputedStyle(el).color)

async function hoverChanges(page: Page, link: Locator, inner?: Locator) {
  const target = inner ?? link
  await link.scrollIntoViewIfNeeded()
  await page.mouse.move(1, 1)
  const before = await colour(target)
  await link.hover()
  await expect.poll(() => colour(target)).not.toBe(before)
}

const underlined = (l: Locator) => l.evaluate((el) => getComputedStyle(el).textDecorationLine)

test.describe("on a desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test("the study ending's links answer a hover", async ({ page }) => {
    await page.goto(STUDY)
    const bar = page.locator("section").filter({ has: page.getByRole("link", { name: "All work" }) }).last()
    for (const link of [bar.getByRole("link", { name: "All work" }), bar.locator('a[href^="mailto:"]')]) {
      await hoverChanges(page, link)
      await expect.poll(() => underlined(link)).toBe("underline")
    }
  })

  test("an essay row's title answers a hover", async ({ page }) => {
    await page.goto("/articles")
    const row = page.locator(".work-row").first()
    await hoverChanges(page, row, row.locator("h2"))
  })

  test("the photo dots keep their desktop spacing", async ({ page }) => {
    await page.goto("/")
    const dots = page.getByRole("button", { name: /^Go to photo/ })
    await dots.first().scrollIntoViewIfNeeded()
    const a = await dots.nth(0).boundingBox()
    const b = await dots.nth(1).boundingBox()
    expect(Math.round(b!.x - a!.x)).toBeLessThanOrEqual(16)
  })
})

test("on a desktop the filter chips keep their height", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/articles")
  const chip = page.getByRole("group", { name: "Filter articles by category" }).getByRole("button").first()
  expect(await chip.evaluate((el: HTMLElement) => el.offsetHeight)).toBeLessThan(24)
})

test.describe("on a phone", () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["iPhone 13"]
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test("nothing on the email builder study runs off the screen", async ({ page }) => {
    await page.goto(STUDY)
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        scrollTo(0, y)
        await new Promise((r) => setTimeout(r, 30))
      }
    })
    const wide = await page.evaluate(() =>
      [...document.querySelectorAll("main *")]
        .filter((e) => {
          if (e.getBoundingClientRect().right <= innerWidth + 1) return false
          // Inside a box that scrolls sideways on its own is fine.
          for (let a = e.parentElement; a && a !== document.body; a = a.parentElement)
            if (/auto|scroll/.test(getComputedStyle(a).overflowX)) return false
          return true
        })
        .map((e) => `${e.tagName} ${e.textContent?.slice(0, 40)}`),
    )
    expect(wide).toEqual([])
  })

  const bigEnough = async (l: Locator) => {
    const n = await l.count()
    expect(n).toBeGreaterThan(0)
    // Layout size, which an entrance animation's transform can't shave.
    for (let i = 0; i < n; i++) {
      const box = await l.nth(i).evaluate((el: HTMLElement) => ({ w: el.offsetWidth, h: el.offsetHeight }))
      expect(box.h, `control ${i}`).toBeGreaterThanOrEqual(24)
      expect(box.w, `control ${i}`).toBeGreaterThanOrEqual(24)
    }
  }

  test("essay filter chips are big enough to tap", async ({ page }) => {
    await page.goto("/articles")
    await bigEnough(page.getByRole("group", { name: "Filter articles by category" }).getByRole("button"))
  })

  test("gallery filter chips are big enough to tap", async ({ page }) => {
    await page.goto("/gallery")
    await bigEnough(page.locator('[aria-label="Shot filters"] button'))
  })

  test("the photo dots are big enough to tap, without overlapping", async ({ page }) => {
    await page.goto("/")
    const dots = page.getByRole("button", { name: /^Go to photo/ })
    await dots.first().scrollIntoViewIfNeeded()
    await bigEnough(dots)
    const a = await dots.nth(0).boundingBox()
    const b = await dots.nth(1).boundingBox()
    expect(b!.x).toBeGreaterThanOrEqual(a!.x + a!.width - 0.5)
  })

  test("the study ending's links are big enough to tap", async ({ page }) => {
    await page.goto(STUDY)
    const bar = page.locator("section").filter({ has: page.getByRole("link", { name: "All work" }) }).last()
    await bigEnough(bar.getByRole("link", { name: "All work" }))
    await bigEnough(bar.locator('a[href^="mailto:"]'))
  })
})
