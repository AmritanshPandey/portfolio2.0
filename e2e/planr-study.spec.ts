import { expect, test } from "@playwright/test"

// The PlanR case study (app/work/planr): hidden until its open facts are in,
// and every piece of it works with a keyboard and on a phone.

const PAGE = "/work/planr"

test("the page is hidden: kept out of search, the sitemap and every link on the site", async ({ page, request }) => {
  await page.goto(PAGE)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
  const sitemap = await (await request.get("/sitemap.xml")).text()
  expect(sitemap).not.toContain("/work/planr")
  for (const path of ["/", "/work/white-label-rfp", "/gallery", "/explorations/personal-execution-system"]) {
    await page.goto(path)
    await expect(page.locator("a[href*='/work/planr']")).toHaveCount(0)
  }
})

test("the three phones act, and every change can be undone", async ({ page }) => {
  await page.goto(PAGE)
  const work = page.locator("#the-work")

  await work.getByRole("button", { name: "Add", exact: true }).click()
  await expect(work.getByText("Added Dentist. Tue 22 Dec at 3:00 PM.")).toBeVisible()
  await expect(work.getByRole("button", { name: "Undo" }).first()).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(work.getByRole("button", { name: "Add", exact: true })).toBeVisible()

  await work.getByRole("button", { name: "Do it today" }).click()
  await expect(work.getByText("2/7 done")).toBeVisible()
  await work.getByRole("button", { name: "Undo" }).click()
  await expect(work.getByText("2/6 done")).toBeVisible()

  const week = work.getByRole("group", { name: "PlanR next week, drafted" })
  await expect(week.getByText("With these changes:")).toContainText("12h")
  await work.getByRole("checkbox", { name: /Skip Side project/ }).click()
  await expect(week.getByText("With these changes:")).toContainText("14h")
  await work.getByRole("button", { name: "Use this week" }).click()
  await expect(work.getByRole("checkbox", { name: /Skip Vocabulary/ })).toBeDisabled()
})

test("one sentence's path follows the app: the model wakes only when the rules can't finish", async ({ page }) => {
  await page.goto(PAGE)
  const path = page.locator("[data-planr-path]")
  await expect(path.getByText("Reads add, Tuesday and 3:00 PM.")).toBeVisible()
  await expect(path.locator("li").nth(2)).toContainText("skipped")
  await path.getByRole("button", { name: "run a half marathon by april" }).click()
  await expect(path.getByRole("button", { name: "run a half marathon by april" })).toHaveAttribute("aria-pressed", "true")
  await expect(path.locator("li").nth(2)).toContainText("Drafts the title, checkpoints and sessions.")
  await expect(path.locator("li").nth(2)).toContainText("used")
})

test("follow-through and weekly load use the app's limits", async ({ page }) => {
  await page.goto(PAGE)
  const follow = page.locator("[data-planr-follow]")
  await expect(follow.getByText("Move Gym to early morning")).toBeVisible()
  await expect(follow.getByText("You finish 17% of what you plan late in the evening, and 83% early in the morning.")).toBeVisible()
  await follow.getByLabel("Record").selectOption("3")
  await expect(follow.getByText("Nothing yet")).toBeVisible()
  await follow.getByLabel("Record").selectOption("12")
  await follow.getByLabel("Gym is planned").selectOption("early")
  await expect(follow.getByText("Nothing to change")).toBeVisible()

  const week = page.locator("[data-planr-week]")
  await expect(week.getByText("This is a stretch")).toBeVisible()
  await expect(week.getByText("That is 1.3 times what you usually finish.", { exact: false })).toBeVisible()
  const slider = week.getByRole("slider")
  await slider.focus()
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft")
  await expect(week.getByText("This week fits")).toBeVisible()
  for (let i = 0; i < 16; i++) await page.keyboard.press("ArrowRight")
  await expect(week.getByText("This is too much")).toBeVisible()
})

for (const width of [390, 1440]) {
  test(`at ${width}px nothing runs past the screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(PAGE)
    await expect(page.locator("h1")).toContainText("actually follow through")
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
}
