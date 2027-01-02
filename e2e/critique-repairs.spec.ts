import { expect, test, type Locator } from "@playwright/test"

// Repairs from the December 2026 portfolio critique: the things a careful
// reader caught on the case studies.

/** WCAG contrast of an element's text against a solid background colour. */
async function contrast(el: Locator) {
  return el.evaluate((node) => {
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number)
    const lum = ([r, g, b]: number[]) => {
      const f = (v: number) => {
        v /= 255
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
    }
    const style = getComputedStyle(node)
    let bg = style.backgroundColor
    for (let n: Element | null = node; n && rgb(bg).length && bg.endsWith(", 0)"); n = n.parentElement) bg = getComputedStyle(n).backgroundColor
    const [a, b] = [lum(rgb(style.color)), lum(rgb(bg))]
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  })
}

test("PartnerBank's layers stand on their base: L1 at the bottom, L4 on top", async ({ page }) => {
  await page.goto("/work/white-label-rfp")
  const refs = await page.locator("#the-call .cinema-stage ol li p.ledger-label").allInnerTexts()
  expect(refs.map((r) => r.trim())).toEqual(["L4", "L3", "L2", "L1"])
})

test("money coming in is never in the brand's red, and still carries its sign", async ({ page }) => {
  await page.goto("/work/white-label-rfp")
  const credit = page.getByText("+4,200.00").first()
  await credit.scrollIntoViewIfNeeded()
  expect(await credit.evaluate((el) => getComputedStyle(el).color)).toBe("rgb(21, 128, 61)")
  expect(await contrast(credit)).toBeGreaterThanOrEqual(4.5)
})

test("every brand's Add to Cart reads at 4.5:1 or more", async ({ page }) => {
  await page.goto("/work/d2c-platform")
  const buttons = page.getByText("Add to Cart", { exact: true })
  expect(await buttons.count()).toBeGreaterThanOrEqual(3)
  for (const b of await buttons.all()) expect(await contrast(b)).toBeGreaterThanOrEqual(4.5)
})

test.describe("Agent Pay on a phone", () => {
  test.use({ viewport: { width: 360, height: 780 } })

  test("the journey runs down the page and names the three moments in words", async ({ page }) => {
    await page.goto("/work/agent-commerce")
    const steps = page.locator("#silent-guardian ol").last().locator("li")
    await expect(steps).toHaveCount(7)
    const xs = await steps.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)))
    expect(new Set(xs).size).toBe(1)
    for (const words of ["Mastercard appears", "Trust signal", "Protected by MC"]) {
      await expect(page.locator("#silent-guardian").getByText(words, { exact: true })).toBeVisible()
    }
    // The curve, too small to read here, gives way to the steps.
    await expect(page.locator("#silent-guardian svg[aria-label^='User anxiety']")).toBeHidden()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
})

test("the live demo is laid out at 393px and scaled to fit its phone frame", async ({ page }) => {
  await page.route("https://agent-pay-demo.vercel.app/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<body style='margin:0'><div style='width:393px;height:20px'></div></body>" }),
  )
  await page.goto("/work/agent-commerce")
  const section = page.locator("#live-demo")
  await section.scrollIntoViewIfNeeded()
  await section.getByRole("button", { name: "Try the live demo" }).click()
  const frame = section.locator("iframe")
  await expect(frame).toHaveCSS("opacity", "1")
  expect(await frame.evaluate((el) => (el as HTMLIFrameElement).offsetWidth)).toBe(393)
  const screen = (await frame.locator("xpath=..").boundingBox())!
  const shown = (await frame.boundingBox())!
  expect(Math.abs(shown.width - screen.width)).toBeLessThanOrEqual(1)
  expect(Math.abs(shown.height - screen.height)).toBeLessThanOrEqual(1)
})
