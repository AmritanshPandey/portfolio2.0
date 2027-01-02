import { expect, test, type Page } from "@playwright/test"

// PartnerBank's chapters as pinned scenes (components/study/cinema.tsx,
// docs/superpowers/specs/2026-11-29-study-cinema-design.md). The pin is CSS
// on desktop pointers; the motion plays only in live mode; everywhere else
// each scene rests at its end, fully readable.

const STUDY = "/work/white-label-rfp"

/** Scroll to `t` (0 to 1) of the scene in `#id` (or the opening scene), in steps, as a reader would. */
async function scrollScene(page: Page, id: string | null, t: number) {
  const y = await page.evaluate(
    ([id, t]) => {
      const block = (id ? document.querySelector(`#${id} [data-cinema]`) : document.querySelector("[data-cinema]")) as HTMLElement
      const stage = block.firstElementChild as HTMLElement
      const pin = parseFloat(getComputedStyle(stage).top) || 0
      const top = block.getBoundingClientRect().top + window.scrollY
      return Math.round(top - pin + (t as number) * (block.offsetHeight - stage.offsetHeight))
    },
    [id, t] as const,
  )
  for (const s of [y - 900, y - 450, y]) {
    await page.evaluate((s) => window.scrollTo(0, s), s)
    await page.waitForTimeout(120)
  }
  await page.waitForTimeout(500)
}

test.describe("on a desktop pointer", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test("every scene pins its stage, and its chapter keeps its id and label", async ({ page }) => {
    await page.goto(STUDY)
    const stages = page.locator("[data-cinema] > .cinema-stage")
    await expect(stages).toHaveCount(5)
    for (const position of await stages.evaluateAll((els) => els.map((el) => getComputedStyle(el).position))) expect(position).toBe("sticky")
    for (const id of ["problem", "the-call", "the-work", "impact", "reflection"]) {
      await expect(page.locator(`section#${id}[data-chapter]`)).toHaveCount(1)
    }
  })

  test("the hero's picture is the study's only opening picture, and the summary follows it", async ({ page }) => {
    for (const path of ["/work/white-label-rfp", "/work/agent-commerce", "/work/d2c-platform", "/work/citizen-safety", "/work/email-builder"]) {
      await page.goto(path)
      // Once in the hero, and never again in a scene (the one at the foot is the next study).
      await expect(page.locator("[data-cs-hero-aside] [data-work-frame]")).toHaveCount(1)
      await expect(page.locator(`[data-cinema] [data-work-frame], [data-work-frame='${path.split("/").pop()}']`)).toHaveCount(1)
      // The picture takes seven of the sheet's twelve columns.
      const frame = (await page.locator("[data-cs-hero-aside] [data-work-frame]").boundingBox())!.width
      const sheet = (await page.locator("[data-cs-hero-grid]").boundingBox())!.width
      expect(frame).toBeGreaterThan(sheet * 0.55)
    }
  })

  test("a scene's stage is never empty, even before it plays", async ({ page }) => {
    // The two ink scenes the critique saw as black screens.
    for (const [path, id] of [["/work/email-builder", "the-call"], ["/work/agent-commerce", "silent-guardian"]]) {
      await page.goto(path)
      await page.waitForTimeout(800)
      await scrollScene(page, id, 0)
      const title = page.locator(`#${id} .cinema-stage h2`).first()
      await expect(title).toBeInViewport()
      const opacity = await title.evaluate((el) => {
        let o = 1
        for (let n: Element | null = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity)
        return o
      })
      expect(opacity).toBe(1)
    }
  })

  test("the work reel slides sideways as the page scrolls", async ({ page }) => {
    await page.goto(STUDY)
    await page.waitForTimeout(1000)
    await scrollScene(page, "the-work", 0.05)
    const reel = page.locator("#the-work [role=group] > div").first()
    const a = await reel.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41)
    await scrollScene(page, "the-work", 0.9)
    const b = await reel.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41)
    expect(b).toBeLessThan(a - 200)
  })

  test("impact lands every stated figure, and 31 counts up to its value", async ({ page }) => {
    await page.goto(STUDY)
    await page.waitForTimeout(1000)
    await scrollScene(page, "impact", 1)
    const figures = page.locator("#impact dl dd.tabular-nums")
    await expect(figures).toHaveCount(3)
    await expect(figures.nth(0)).toHaveText("~10 → ~3")
    await expect(figures.nth(1)).toContainText("8 → 31")
    await expect(figures.nth(2)).toHaveText("1 file")
  })
})

// Every study, staged the same way: pinned chapters under the hero, the
// same chapter ids, and each scene readable at rest.
const STUDIES: [string, string[], number][] = [
  ["/work/white-label-rfp", ["problem", "the-call", "the-work", "impact", "reflection"], 5],
  ["/work/agent-commerce", ["problem", "silent-guardian", "impact", "reflection"], 4],
  ["/work/d2c-platform", ["problem", "the-call", "impact", "reflection"], 4],
  ["/work/citizen-safety", ["problem", "the-call", "the-work", "impact", "reflection"], 5],
  ["/work/email-builder", ["problem", "the-call", "the-work", "impact", "reflection"], 5],
]

for (const [path, scenes, count] of STUDIES) {
  test(`${path}: its chapters play as pinned scenes`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(path)
    const stages = page.locator("[data-cinema] > .cinema-stage")
    await expect(stages).toHaveCount(count)
    for (const id of scenes) await expect(page.locator(`section#${id}[data-chapter] [data-cinema]`)).toHaveCount(1)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test(`${path}: on a phone every scene's title is in the flow, unpinned`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(path)
    for (const id of scenes) {
      const title = page.locator(`#${id} h2`).first()
      await title.scrollIntoViewIfNeeded()
      await expect(title).toBeVisible()
    }
    const positions = await page.locator(".cinema-stage").evaluateAll((els) => els.map((el) => getComputedStyle(el).position))
    expect(new Set(positions)).toEqual(new Set(["relative"]))
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
}

for (const [name, setup] of [
  ["with reduced motion", async (page: Page) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 1440, height: 900 })
  }],
  ["on a phone", async (page: Page) => page.setViewportSize({ width: 390, height: 844 })],
] as const) {
  test(`${name}, every chapter's title and figures are there at rest`, async ({ page }) => {
    await setup(page)
    await page.goto(STUDY)
    await page.waitForTimeout(800)
    for (const id of ["problem", "the-call", "the-work", "impact", "reflection"]) {
      const title = page.locator(`#${id} h2`).first()
      await title.scrollIntoViewIfNeeded()
      await expect(title).toBeVisible()
      expect(await title.evaluate((el) => Number(getComputedStyle(el.closest("[style*=opacity]") ?? el).opacity))).toBe(1)
    }
    await expect(page.locator("#impact dl dd.tabular-nums").nth(1)).toContainText("31")
    if (name === "on a phone") {
      const positions = await page.locator(".cinema-stage").evaluateAll((els) => els.map((el) => getComputedStyle(el).position))
      expect(new Set(positions)).toEqual(new Set(["relative"]))
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow).toBeLessThanOrEqual(0)
    } else {
      // Still pinned, but nothing moves: no scene transforms.
      const moved = await page.locator("[data-cinema-live]").count()
      expect(moved).toBe(0)
    }
  })
}
