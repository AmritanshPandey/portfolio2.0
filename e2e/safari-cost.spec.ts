import { expect, test } from "@playwright/test"

// Safari redraws a backdrop or a blended layer whenever what is under it
// changes, and the home page has moving canvases under both. So WebKit gets
// a cheaper version of each (app/globals.css, gated on
// `@supports (font: -apple-system-body)`); other engines keep the full one.

test("the cursor blends where it is cheap, and is drawn plain on WebKit", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  await page.mouse.move(400, 400)
  const blend = await page.locator(".cursor-dot").evaluate((el) => getComputedStyle(el).mixBlendMode)
  expect(blend).toBe(browserName === "webkit" ? "normal" : "difference")
})

test("glass keeps its blur on WebKit, without the extra colour passes", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  const nav = await page.locator(".glass").first().evaluate((el) => {
    const cs = getComputedStyle(el)
    return cs.backdropFilter || cs.getPropertyValue("-webkit-backdrop-filter")
  })
  expect(nav).toContain("blur(")
  if (browserName === "webkit") expect(nav).not.toContain("saturate")
  else expect(nav).toContain("saturate")
})
