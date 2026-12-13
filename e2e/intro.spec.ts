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

/** Open the home page as early as possible, before load, while the intro is young. */
async function arrive(page: Page, path = "/") {
  await page.goto(path, { waitUntil: "commit" })
  await page.waitForSelector("[data-intro]", { state: "attached" })
}

/** The lift animation's clock, in ms since the intro began (null once it's gone). */
const clock = (page: Page) =>
  ink(page).evaluate((el) => {
    const a = el.getAnimations().find((x) => (x as CSSAnimation).animationName?.startsWith("intro-lift"))
    return a ? Number(a.currentTime) : null
  })

/** Sample the ink's top edge and the first headline line's progress every frame for `ms`. */
const sample = (page: Page, ms: number) =>
  page.evaluate(
    (ms) =>
      new Promise<{ top: number[]; line: number[] }>((resolve) => {
        const el = document.querySelector("[data-intro]")!
        const line = document.querySelector('[data-hero-line="1"]')!
        const out = { top: [] as number[], line: [] as number[] }
        const t0 = performance.now()
        const tick = () => {
          const shown = getComputedStyle(el).display !== "none"
          out.top.push(shown ? el.getBoundingClientRect().top : -Infinity)
          const a = line.getAnimations()[0]
          out.line.push(a ? Number(a.effect?.getComputedTiming().progress ?? 1) : 1)
          if (performance.now() - t0 < ms) requestAnimationFrame(tick)
          else resolve(out)
        }
        requestAnimationFrame(tick)
      }),
    ms,
  )

/** The ink only ever moves up (or goes): its top never comes back down. */
const onlyUp = (top: number[]) => top.every((t, i) => i === 0 || t <= top[i - 1] + 0.5)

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
  await arrive(page)
  expect(await playing(page)).toBe(true)
  // Before the lift (by the intro's own clock), the ink covers the screen.
  const t = await clock(page)
  if (t !== null && t < 900) expect(await cover(page)).toBeGreaterThan(0.99)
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

test("the hero lands as the ink lifts, in one smooth rise", async ({ page }) => {
  await arrive(page)
  const start = await page.locator('[data-hero-line="1"]').evaluate((el) => el.getAnimations()[0]?.effect?.getComputedTiming().delay)
  expect(Number(start)).toBeGreaterThanOrEqual(1000)
  const { line } = await sample(page, 2600)
  // It rises through the middle, never backwards, never in one jump, and lands.
  expect(line.filter((p) => p > 0.1 && p < 0.9).length).toBeGreaterThanOrEqual(5)
  expect(line.every((p, i) => i === 0 || p >= line[i - 1] - 0.001)).toBe(true)
  expect(Math.max(...line.slice(1).map((p, i) => p - line[i]))).toBeLessThan(0.35)
  expect(line.at(-1)).toBe(1)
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

test("a click lifts it at once, and the hero still lands", async ({ page }) => {
  await arrive(page)
  await page.mouse.click(700, 450)
  const { top, line } = await sample(page, 1500)
  expect(onlyUp(top)).toBe(true)
  expect(top.findIndex((t) => t === -Infinity || t < -890)).toBeLessThan(40)
  // The statement still rises through its middle after a skip.
  expect(line.filter((p) => p > 0.1 && p < 0.9).length).toBeGreaterThanOrEqual(3)
  expect(line.at(-1)).toBe(1)
})

test("a click during the lift never drops the ink back", async ({ page }) => {
  await arrive(page)
  // Wait in the page, frame by frame, for the lift to be under way (it's 420ms long).
  const at = await ink(page).evaluate(
    (el) =>
      new Promise<number>((resolve) => {
        const tick = () => {
          const a = el.getAnimations().find((x) => (x as CSSAnimation).animationName === "intro-lift")
          const t = Number(a?.currentTime ?? 0)
          if (!a || t > 1080) resolve(t)
          else requestAnimationFrame(tick)
        }
        tick()
      }),
  )
  expect(at).toBeGreaterThan(1080)
  await page.mouse.click(700, 450)
  const { top } = await sample(page, 600)
  expect(onlyUp(top)).toBe(true)
})

test("a click after the intro brings nothing back", async ({ page }) => {
  await arrive(page)
  await expect.poll(() => playing(page), { timeout: 3000 }).toBe(false)
  // On the headline, not a link: the test is about the ink, not navigation.
  const h1 = (await page.locator("h1").boundingBox())!
  await page.mouse.click(h1.x + 20, h1.y + 20)
  await page.mouse.wheel(0, 200)
  const { top } = await sample(page, 400)
  expect(top.every((t) => t === -Infinity)).toBe(true)
})

test("a page that wakes up late doesn't flash the ink back", async ({ page }) => {
  // The script arrives after the lift is over, as on a slow phone.
  await page.route("**/_next/static/chunks/**", async (route) => {
    await new Promise((r) => setTimeout(r, 2200))
    await route.continue()
  })
  await arrive(page)
  await page.waitForLoadState("load")
  await expect.poll(() => playing(page), { timeout: 3000 }).toBe(false)
  // On the headline, not a link: the test is about the ink, not navigation.
  const h1 = (await page.locator("h1").boundingBox())!
  await page.mouse.click(h1.x + 20, h1.y + 20)
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(100)
    expect(await cover(page)).toBe(0)
  }
})

test("a wheel lifts it too", async ({ page }) => {
  await arrive(page)
  await page.mouse.move(700, 450)
  await page.mouse.wheel(0, 100)
  const { top } = await sample(page, 700)
  expect(onlyUp(top)).toBe(true)
  expect(top.at(-1)).toBe(-Infinity)
})

test("a key lifts it at once", async ({ page }) => {
  await arrive(page)
  await page.keyboard.press("Space")
  await expect.poll(() => cover(page), { timeout: 900 }).toBe(0)
})

test("going home again later plays nothing", async ({ page }) => {
  await page.goto("/")
  await expect.poll(() => playing(page), { timeout: 3000 }).toBe(false)
  await page.getByRole("link", { name: "Gallery" }).first().click()
  await expect(page).toHaveURL(/\/gallery$/)
  await page.getByRole("link", { name: "Home" }).first().click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator("h1")).toBeVisible()
  // The hero lands on its own timing again, not the intro's.
  const delay = await page.locator('[data-hero-line="1"]').evaluate((el) => getComputedStyle(el).animationDelay)
  expect(delay).toBe("0.04s")
})

test("a link to a section plays nothing", async ({ page }) => {
  await page.goto("/#work")
  expect(await playing(page)).toBe(false)
})

test("a tab opened in the background keeps the intro for later", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(document, "visibilityState", { get: () => "hidden" })
  })
  await page.goto("/")
  expect(await playing(page)).toBe(false)
  expect(await page.evaluate(() => localStorage.getItem("ap:intro"))).toBeNull()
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
