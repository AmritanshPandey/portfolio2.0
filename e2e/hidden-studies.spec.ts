import { expect, test } from "@playwright/test"

// Studies taken off the site (lib/data/work.ts HIDDEN): the page still works
// by its URL, but nothing lists or links to it, and search is told to skip it.

const HIDDEN = "/work/email-builder"

test("a hidden study still opens with its picture, kept out of search", async ({ page }) => {
  await page.goto(HIDDEN)
  await expect(page.locator("h1")).toContainText("no-code email infrastructure")
  await expect(page.locator("[data-cs-hero-aside] [data-work-frame='email-builder']")).toHaveCount(1)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
  await expect(page.locator("[data-study-next]")).toHaveCount(0)
})

test("nothing lists or links to a hidden study", async ({ page, request }) => {
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain(HIDDEN)
  for (const path of ["/", "/gallery", "/work/white-label-rfp", "/work/citizen-safety"]) {
    await page.goto(path)
    await expect(page.locator(`a[href='${HIDDEN}']`)).toHaveCount(0)
  }
})
