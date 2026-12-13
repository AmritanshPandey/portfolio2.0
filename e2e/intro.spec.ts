import { expect, test, type Page } from "@playwright/test"

// The first-visit intro (docs/superpowers/specs/2026-12-13-first-visit-intro-design.md):
// a first full load of the home page opens under ink with the name, then the
// ink lifts off as the hero lands. Once per browser.
//
// The rest of the suite runs as a visitor who has already seen it
// (playwright.config.ts); these tests start as a stranger.
test.use({ storageState: { cookies: [], origins: [] }, viewport: { width: 1440, height: 900 } })

const ink = (page: Page) => page.locator("[data-intro]")
const playing = (page: Page) => page.evaluate(() => document.documentElement.classList.contains("intro"))

/** How much of the screen the ink covers, 0 to 1. */
const cover = (page: Page) =>
  ink(page).evaluate((el) => {
    if (getComputedStyle(el).display === "none") return 0
    const r = el.getBoundingClientRect()
    const h = Math.max(0, Math.min(innerHeight, r.bottom) - Math.max(0, r.top))
    const w = Math.max(0, Math.min(innerWidth, r.right) - Math.max(0, r.left))
    return (h * w) / (innerWidth * innerHeight)
  })

test("a first visit opens under ink and lifts off", async ({ page }) => {
  await page.goto("/")
  expect(await playing(page)).toBe(true)
  expect(await cover(page)).toBeGreaterThan(0.99)
  await expect(ink(page)).toContainText("Amritansh Pandey")
  await expect(ink(page)).toContainText("Senior UX Designer")
  expect(await ink(page).getAttribute("aria-hidden")).toBe("true")
  // Over the nav too.
  const z = await ink(page).evaluate((el) => Number(getComputedStyle(el).zIndex))
  const navZ = await page.locator("nav").first().evaluate((el) => {
    let n: Element | null = el
    let best = 0
    while (n) { best = Math.max(best, Number(getComputedStyle(n).zIndex) || 0); n = n.parentElement }
    return best
  })
  expect(z).toBeGreaterThan(navZ)
  await expect.poll(() => cover(page), { timeout: 2500 }).toBe(0)
  await expect.poll(() => playing(page)).toBe(false)
  await expect(page.locator("h1")).toBeInViewport()
})

test("the hero lands as the ink lifts, not under it", async ({ page }) => {
  await page.goto("/")
  // Mid-intro the statement hasn't risen yet: its entrance waits for the lift.
  const start = await page.locator('[data-hero-line="1"]').evaluate((el) => el.getAnimations()[0]?.effect?.getComputedTiming().delay)
  expect(Number(start)).toBeGreaterThanOrEqual(1000)
})

test("a second visit plays nothing", async ({ page }) => {
  await page.goto("/")
  await page.reload()
  expect(await playing(page)).toBe(false)
  await expect(ink(page)).toBeHidden()
})

test("a reload mid-intro doesn't replay it", async ({ page }) => {
  await page.goto("/")
  expect(await playing(page)).toBe(true)
  await page.reload()
  expect(await playing(page)).toBe(false)
})

test("a click lifts it at once", async ({ page }) => {
  await page.goto("/")
  await page.waitForTimeout(250)
  expect(await cover(page)).toBeGreaterThan(0.99)
  await page.mouse.click(700, 450)
  await expect.poll(() => cover(page), { timeout: 700 }).toBe(0)
})

test("a key lifts it at once", async ({ page }) => {
  await page.goto("/")
  await page.waitForTimeout(250)
  await page.keyboard.press("Space")
  await expect.poll(() => cover(page), { timeout: 700 }).toBe(0)
})

test("going home again later plays nothing", async ({ page }) => {
  await page.goto("/")
  await expect.poll(() => playing(page), { timeout: 3000 }).toBe(false)
  await page.getByRole("link", { name: "Gallery" }).first().click()
  await expect(page).toHaveURL(/\/gallery$/)
  await page.getByRole("link", { name: "Home" }).first().click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator("h1")).toBeVisible()
  expect(await cover(page)).toBe(0)
})

test("landing elsewhere plays nothing", async ({ page }) => {
  await page.goto("/gallery")
  expect(await playing(page)).toBe(false)
})

test("with reduced motion there is no ink", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  expect(await playing(page)).toBe(false)
  await expect(ink(page)).toBeHidden()
})

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false })
  test("there is no ink", async ({ page }) => {
    await page.goto("/")
    await expect(ink(page)).toBeHidden()
    await expect(page.locator("h1")).toBeVisible()
  })
})
