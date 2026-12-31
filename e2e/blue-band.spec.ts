import { expect, test, type Page } from "@playwright/test"

// Ultramarine as a ground: Approach and the footer sit on solid blue, and the
// main action is the same blue, in both themes. Everything on it stays legible.

const BLUE = "rgb(46, 60, 255)"
const WHITE = "rgb(255, 255, 255)"

const paint = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => {
    const s = getComputedStyle(el)
    return { bg: s.backgroundColor, color: s.color }
  })

const contrast = (a: string, b: string) => {
  const lum = (c: string) => {
    const [r, g, bl] = c.match(/[\d.]+/g)!.slice(0, 3).map((v) => {
      const x = Number(v) / 255
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

for (const theme of ["light", "dark"]) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme)
      await page.goto("/")
      await expect(page.locator("html")).toHaveClass(new RegExp(theme))
    })

    test("approach and the footer are blue, with readable text", async ({ page }) => {
      for (const band of ["#approach", "footer"]) expect((await paint(page, band)).bg).toBe(BLUE)
      for (const text of ["#approach h2", "#approach .approach-step-title", "#approach .approach-step-body", "footer .ledger-label"]) {
        expect(contrast((await paint(page, text)).color, BLUE), text).toBeGreaterThanOrEqual(4.5)
      }
    })

    test("the main action is blue on the page and white on the band", async ({ page }) => {
      expect(await paint(page, "#hero a.btn-ink")).toEqual({ bg: BLUE, color: WHITE })
      expect(await paint(page, "footer a.btn-ink")).toEqual({ bg: WHITE, color: BLUE })
    })
  })
}
