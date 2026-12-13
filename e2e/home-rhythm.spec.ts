import { devices, expect, test, type Page } from "@playwright/test"

// The home page's rhythm (docs/superpowers/specs/2026-12-09-home-rhythm-design.md):
// Approach is the one ink band, with its word set huge; Insights holds its
// header at the side while the essays pass; the rest stay quiet paper.

const bg = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => getComputedStyle(el).backgroundColor)

const fontSize = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize))

const oneLine = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => {
    const size = parseFloat(getComputedStyle(el).fontSize)
    return el.getBoundingClientRect().height < size * 1.3
  })

test.describe("on a desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test("approach is the ink band", async ({ page }) => {
    await page.goto("/")
    expect(await bg(page, "#approach")).toBe("rgb(16, 16, 16)")
  })

  test("the approach heading is set like every other section title", async ({ page }) => {
    await page.goto("/")
    const approach = await fontSize(page, "#approach h2")
    expect(approach).toBe(await fontSize(page, "#explorations h2"))
    expect(approach).toBe(await fontSize(page, "#insights h2"))
    await expect(page.locator("#approach h2")).toHaveClass(/type-section-title/)
  })

  test("the scene draws light glyphs on ink", async ({ page }) => {
    await page.goto("/")
    await page.locator("#approach").scrollIntoViewIfNeeded()
    await expect
      .poll(
        () =>
          page.locator("#approach .ledger canvas").first().evaluate((c: HTMLCanvasElement) => {
            const data = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data
            let sum = 0
            let n = 0
            for (let i = 0; i < data.length; i += 4) {
              if (data[i + 3] > 128) {
                sum += (data[i] + data[i + 1] + data[i + 2]) / 3
                n++
              }
            }
            return n > 200 ? sum / n : 0
          }),
        { timeout: 5000 },
      )
      .toBeGreaterThan(100)
  })

  // The ground keeps quiet around the word, not across the whole band: beside
  // it, to the right, the field still draws.
  test("the ground runs on beside the word", async ({ page }) => {
    await page.goto("/")
    await page.locator("#approach").scrollIntoViewIfNeeded()
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const h = document.querySelector("#approach h2")!
            const range = document.createRange()
            range.selectNodeContents(h)
            const word = range.getBoundingClientRect()
            const c = document.querySelector<HTMLCanvasElement>("#approach .ledger canvas")!
            const box = c.getBoundingClientRect()
            const sx = c.width / box.width
            const sy = c.height / box.height
            const x0 = Math.round((word.right + 80 - box.left) * sx)
            const x1 = Math.round((box.right - 40 - box.left) * sx)
            const y0 = Math.round((word.top - box.top) * sy)
            const y1 = Math.round((word.bottom - box.top) * sy)
            if (x1 - x0 < 20 || y1 - y0 < 20) return -1
            const data = c.getContext("2d")!.getImageData(x0, y0, x1 - x0, y1 - y0).data
            let n = 0
            for (let i = 3; i < data.length; i += 4) if (data[i] > 128) n++
            return n
          }),
        { timeout: 5000 },
      )
      .toBeGreaterThan(20) // 0 when the whole band went quiet
  })

  test("in dark the band still reads as a band", async ({ page }) => {
    // The visitor's stored choice, as next-themes reads it on load.
    await page.addInitScript(() => localStorage.setItem("theme", "dark"))
    await page.goto("/")
    await expect(page.locator("html")).toHaveClass(/\bdark\b/)
    expect(await bg(page, "#approach")).toBe("rgb(26, 26, 25)")
    expect(await bg(page, "#approach")).not.toBe(await bg(page, "body"))
  })
})

test("Explorations, Approach and Insights open without a rule; Work keeps one", async ({ page }) => {
  await page.goto("/")
  for (const id of ["#explorations", "#approach", "#insights"]) {
    await expect(page.locator(`${id} .rule-ink`)).toHaveCount(0)
  }
  await expect(page.locator("#work .rule-ink")).toHaveCount(1)
})

test("Explorations leaves paper between its cards and the Approach band", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  const gap = await page.evaluate(() => {
    const ex = document.querySelector("#explorations .ledger")!.getBoundingClientRect()
    const ap = document.querySelector("#approach")!.getBoundingClientRect()
    return ap.top - ex.bottom
  })
  expect(gap).toBeGreaterThanOrEqual(64)
})

test.describe("on a phone", () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["iPhone 13"]
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test("the heading fits a phone", async ({ page }) => {
    await page.goto("/")
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect(await oneLine(page, "#approach h2")).toBe(true)
  })
})

// Insights: on a desktop its header holds in a side column while the essays
// pass; the list starts off-centre, clear of it. Phones keep the stack.

/** The right edge of the Insights heading's text, and the list's left edge. */
const clearance = (page: Page) =>
  page.evaluate(() => {
    const h = document.querySelector("#insights h2")!
    const range = document.createRange()
    range.selectNodeContents(h)
    const text = range.getBoundingClientRect()
    const desc = document.querySelector("#insights h2 + p")?.getBoundingClientRect()
    const list = document.querySelector("#insights .work-index")!.getBoundingClientRect()
    return { textRight: Math.max(text.right, desc?.right ?? 0), listLeft: list.left }
  })

for (const size of [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
]) {
  test.describe(`at ${size.width}×${size.height}`, () => {
    test.use({ viewport: size })

    test("the list starts off-centre, clear of the title", async ({ page }) => {
      await page.goto("/")
      await page.locator("#insights").scrollIntoViewIfNeeded()
      const { textRight, listLeft } = await clearance(page)
      expect(listLeft).toBeGreaterThan(size.width * 0.3)
      expect(textRight).toBeLessThanOrEqual(listLeft)
    })
  })
}

test.describe("insights on a desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test("the insights title stays while the essays pass", async ({ page }) => {
    await page.goto("/")
    await page.evaluate(() => {
      const top = document.getElementById("insights")!.getBoundingClientRect().top + scrollY
      window.scrollTo(0, top + 200)
    })
    await page.waitForTimeout(300)
    const { top, nav } = await page.evaluate(() => ({
      top: document.querySelector("#insights h2")!.getBoundingClientRect().top,
      nav: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 64,
    }))
    expect(top).toBeGreaterThanOrEqual(nav)
    expect(top).toBeLessThanOrEqual(nav + 80)
  })
})

test.describe("insights on a phone", () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["iPhone 13"]
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test("Approach shows no ASCII stage on a phone", async ({ page }) => {
    await page.goto("/")
    const shown = await page.locator("#approach .approach-stage").evaluateAll((els) =>
      els.filter((e) => getComputedStyle(e).display !== "none").length,
    )
    expect(shown).toBe(0)
    await expect(page.locator("#approach ol li")).toHaveCount(6)
  })

  test("every essay's summary shows in full", async ({ page }) => {
    await page.goto("/")
    await page.locator("#insights").scrollIntoViewIfNeeded()
    const cut = await page.locator("#insights .insight-more").evaluateAll((els) =>
      els.map((m) => {
        const box = (m.firstElementChild as HTMLElement).getBoundingClientRect().height
        const text = (m.firstElementChild!.firstElementChild as HTMLElement).scrollHeight
        return text - box
      }),
    )
    expect(cut.length).toBeGreaterThan(0)
    for (const c of cut) expect(c).toBeLessThanOrEqual(1)
  })

  test("on a phone the header sits above the list", async ({ page }) => {
    await page.goto("/")
    const [h, list] = await Promise.all([
      page.locator("#insights h2").boundingBox(),
      page.locator("#insights .work-index").boundingBox(),
    ])
    expect(h!.y + h!.height).toBeLessThan(list!.y)
  })
})
