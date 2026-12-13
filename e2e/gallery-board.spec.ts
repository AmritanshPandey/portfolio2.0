import { devices, expect, test, type Page } from "@playwright/test"

// The gallery's interface board (docs/superpowers/specs/2026-12-13-gallery-board-design.md):
// on a desktop the grid becomes a board you drag around; phones and reduced
// motion keep the grid.

const frame = (page: Page) => page.locator("[data-gallery-board]")
const board = (page: Page) => page.locator("[data-board]")
const tiles = (page: Page) => page.locator("[data-gallery-board] button[data-tile]")
const grid = (page: Page) => page.locator("[data-gallery-grid]")

/** The board's offset inside its frame, from its transform. */
const pan = (page: Page) =>
  board(page).evaluate((el) => {
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform)
    return { x: Math.round(m.m41), y: Math.round(m.m42) }
  })

async function openBoard(page: Page) {
  await page.goto("/gallery")
  await frame(page).scrollIntoViewIfNeeded()
  await expect(frame(page)).toHaveAttribute("data-ready", "true")
}

/** Press inside the frame at (x, y) from its top-left, move by (dx, dy), release. */
async function drag(page: Page, x: number, y: number, dx: number, dy: number) {
  const box = (await frame(page).boundingBox())!
  await page.mouse.move(box.x + x, box.y + y)
  await page.mouse.down()
  const steps = 8
  for (let i = 1; i <= steps; i++) await page.mouse.move(box.x + x + (dx * i) / steps, box.y + y + (dy * i) / steps)
  await page.mouse.up()
}

const settled = (page: Page) =>
  expect.poll(async () => {
    // Still for a quarter second, so a frame stalled by a busy machine doesn't pass for rest.
    const a = await pan(page)
    await page.waitForTimeout(250)
    const b = await pan(page)
    return a.x === b.x && a.y === b.y
  }).toBe(true)

test.describe("on a desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test("the board replaces the grid on a desktop", async ({ page }) => {
    await openBoard(page)
    await expect(frame(page)).toBeVisible()
    await expect(grid(page)).toBeHidden()
    await expect(tiles(page)).toHaveCount(11)
  })

  test("the board is bigger than its frame and opens centred", async ({ page }) => {
    await openBoard(page)
    const f = (await frame(page).boundingBox())!
    const sizes = await board(page).evaluate((el) => ({ w: el.scrollWidth, h: el.scrollHeight }))
    expect(sizes.w).toBeGreaterThan(f.width * 1.3)
    expect(sizes.h).toBeGreaterThan(f.height * 1.2)
    const p = await pan(page)
    expect(Math.abs(p.x - (f.width - sizes.w) / 2)).toBeLessThanOrEqual(2)
    expect(Math.abs(p.y - (f.height - sizes.h) / 2)).toBeLessThanOrEqual(2)
  })

  test("dragging pans the board and stops at its edges", async ({ page }) => {
    await openBoard(page)
    const start = await pan(page)
    await drag(page, 400, 300, -200, -120)
    await settled(page)
    const moved = await pan(page)
    expect(moved.x).toBeLessThan(start.x - 150)
    expect(moved.y).toBeLessThan(start.y - 90)
    for (let i = 0; i < 6; i++) await drag(page, 200, 200, 900, 600)
    await settled(page)
    expect(await pan(page)).toEqual({ x: 0, y: 0 })
  })

  test("a drag never opens a tile; a click does", async ({ page }) => {
    await openBoard(page)
    // A tile whose middle is well inside the frame (others are clipped by it).
    const f = (await frame(page).boundingBox())!
    const index = await tiles(page).evaluateAll((els, fr) => els.findIndex((e) => {
      const r = e.getBoundingClientRect()
      const cx = r.left + r.width / 2, top = r.top + 40
      return cx > fr.x + 100 && cx < fr.x + fr.width - 100 && top > fr.y + 40 && top < fr.y + fr.height - 60
    }), f)
    expect(index).toBeGreaterThanOrEqual(0)
    const tile = tiles(page).nth(index)
    const box = (await tile.boundingBox())!
    const x = box.x - f.x + box.width / 2
    const y = Math.min(box.y - f.y + 40, f.height - 20)
    await drag(page, x, y, 7, 0)
    await page.waitForTimeout(200)
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await settled(page)
    await page.mouse.click(f.x + x, f.y + y)
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page.getByRole("dialog")).toContainText((await tile.getAttribute("data-title"))!)
  })

  test("a coded tile's preview links to its study", async ({ page }) => {
    await openBoard(page)
    await page.locator('button[data-tile="sos-sketch"]').focus()
    await page.keyboard.press("Enter")
    const link = page.getByRole("dialog").getByRole("link", { name: "Open the study" })
    await expect(link).toHaveAttribute("href", "/work/citizen-safety")
  })

  test("the preview takes focus, shuts out the page, and hands focus back", async ({ page }) => {
    await openBoard(page)
    const opener = page.locator('button[data-tile="sos-sketch"]')
    // The board's coded screens are inert pictures already; count them first.
    const inertBefore = await page.evaluate(() => document.querySelectorAll("[inert]").length)
    await opener.focus()
    await page.keyboard.press("Enter")
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole("button", { name: "Close preview" }).last()).toBeFocused()
    // Everything behind the preview is inert, so focus can't wander there.
    expect(await page.evaluate(() => document.querySelector("main")!.closest("[inert]") !== null)).toBe(true)
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab")
      expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]') || document.activeElement === document.body)).toBe(true)
    }
    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    await expect(opener).toBeFocused()
    expect(await page.evaluate(() => document.querySelectorAll("[inert]").length)).toBe(inertBefore)
  })

  test("filters dim, never remove", async ({ page }) => {
    await openBoard(page)
    await page.getByRole("button", { name: "Mobile", exact: true }).click()
    await expect(tiles(page)).toHaveCount(11)
    await expect.poll(() => tiles(page).evaluateAll((els) => els.filter((e) => Number(getComputedStyle(e).opacity) > 0.9).length)).toBe(1)
    await expect.poll(() => tiles(page).evaluateAll((els) => els.filter((e) => Math.abs(Number(getComputedStyle(e).opacity) - 0.2) < 0.02).length)).toBe(10)
    expect(Number(await page.locator('button[data-tile="sos-sketch"]').evaluate((e) => getComputedStyle(e).opacity))).toBeGreaterThan(0.9)
    await expect(page.getByText("1 shot", { exact: true })).toBeVisible()
  })

  test("the first click after a drag still opens a tile", async ({ page }) => {
    await openBoard(page)
    const f = (await frame(page).boundingBox())!
    await drag(page, 500, 300, -40, 0)
    const index = await tiles(page).evaluateAll((els, fr) => els.findIndex((e) => {
      const r = e.getBoundingClientRect()
      const cx = r.left + r.width / 2, top = r.top + 40
      return cx > fr.x + 100 && cx < fr.x + fr.width - 100 && top > fr.y + 40 && top < fr.y + fr.height - 60
    }), f)
    const box = (await tiles(page).nth(index).boundingBox())!
    await page.mouse.click(box.x + box.width / 2, box.y + 40)
    await expect(page.getByRole("dialog")).toBeVisible()
  })

  test("grabbing a tile at the frame's edge drags with the hand", async ({ page }) => {
    await openBoard(page)
    const f = (await frame(page).boundingBox())!
    // Find a tile cut off by one of the frame's side edges and grab the part that shows.
    const grab = await tiles(page).evaluateAll((els, fr) => {
      const right = fr.x + fr.width
      for (const e of els) {
        const r = e.getBoundingClientRect()
        if (r.bottom < fr.y + 80 || r.top > fr.y + fr.height - 80) continue
        const y = Math.max(r.top, fr.y) + 40
        // Anything within 48px of the edge would be glided into view on focus.
        if (r.left < right - 12 && r.right > right - 48) return { x: Math.max(r.left, right - 48) + 6, y, dir: -1 }
        if (r.right > fr.x + 12 && r.left < fr.x + 48) return { x: Math.min(r.right, fr.x + 48) - 6, y, dir: 1 }
      }
      return null
    }, f)
    expect(grab).not.toBeNull()
    const start = await pan(page)
    await page.mouse.move(grab!.x, grab!.y)
    await page.mouse.down()
    for (let i = 1; i <= 10; i++) {
      await page.mouse.move(grab!.x + grab!.dir * 20 * i, grab!.y)
      await page.waitForTimeout(40)
    }
    expect((await pan(page)).x).toBe(start.x + grab!.dir * 200)
    await page.waitForTimeout(700)
    expect((await pan(page)).x).toBe(start.x + grab!.dir * 200)
    await page.mouse.up()
  })

  test("a press let go outside the board doesn't leave it following the mouse", async ({ page }) => {
    await openBoard(page)
    const f = (await frame(page).boundingBox())!
    await page.mouse.move(f.x + 300, f.y + 3)
    await page.mouse.down()
    await page.mouse.move(f.x + 300, f.y - 2)
    await page.mouse.up()
    const start = await pan(page)
    await page.mouse.move(f.x + 300, f.y + 200, { steps: 5 })
    await page.mouse.move(f.x + 600, f.y + 400, { steps: 5 })
    expect(await pan(page)).toEqual(start)
  })

  test("Tab walks the tiles in reading order", async ({ page }) => {
    // WebKit, like Safari by default, doesn't Tab to buttons.
    test.skip(test.info().project.name === "webkit", "Safari skips buttons on Tab by default")
    await openBoard(page)
    await page.getByRole("button", { name: "Reset view" }).focus()
    const order = await tiles(page).evaluateAll((els) => els.map((e) => e.getAttribute("data-tile")))
    for (const id of order.slice(0, 4)) {
      await page.keyboard.press("Tab")
      expect(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.tile)).toBe(id)
    }
  })

  test("reset view glides back", async ({ page }) => {
    await openBoard(page)
    const start = await pan(page)
    await drag(page, 400, 300, 300, 200)
    await settled(page)
    expect(await pan(page)).not.toEqual(start)
    await page.getByRole("button", { name: "Reset view" }).click()
    await settled(page)
    expect(await pan(page)).toEqual(start)
  })

  test("tab brings a tile into view", async ({ page }) => {
    await openBoard(page)
    const last = tiles(page).last()
    await last.focus()
    await settled(page)
    const t = (await last.boundingBox())!
    const f = (await frame(page).boundingBox())!
    expect(t.x).toBeGreaterThanOrEqual(f.x - 1)
    expect(t.x + Math.min(t.width, f.width)).toBeLessThanOrEqual(f.x + f.width + 1)
    expect(t.y).toBeGreaterThanOrEqual(f.y - 1)
    expect(t.y).toBeLessThan(f.y + f.height)
  })

  test("vertical wheel scrolls the page", async ({ page }) => {
    await openBoard(page)
    const before = await pan(page)
    const y0 = await page.evaluate(() => scrollY)
    const f = (await frame(page).boundingBox())!
    await page.mouse.move(f.x + 300, f.y + 200)
    // WebKit can drop a wheel sent mid-layout, so keep turning it until the page moves.
    await expect(async () => {
      await page.mouse.wheel(0, 300)
      expect(await page.evaluate(() => scrollY)).toBeGreaterThan(y0 + 100)
    }).toPass({ timeout: 5000 })
    expect(await pan(page)).toEqual(before)
  })

  test("a sideways swipe pans the board", async ({ page }) => {
    await openBoard(page)
    const before = await pan(page)
    const f = (await frame(page).boundingBox())!
    await page.mouse.move(f.x + 300, f.y + 200)
    await page.mouse.wheel(200, 0)
    await expect.poll(async () => (await pan(page)).x).toBeLessThan(before.x - 100)
  })

  test("resize re-clamps the board", async ({ page }) => {
    await openBoard(page)
    for (let i = 0; i < 6; i++) await drag(page, 1000, 500, -900, -600)
    await settled(page)
    await page.setViewportSize({ width: 1800, height: 1000 })
    await settled(page)
    const p = await pan(page)
    const f = (await frame(page).boundingBox())!
    const sizes = await board(page).evaluate((el) => ({ w: el.scrollWidth, h: el.scrollHeight }))
    expect(p.x).toBeGreaterThanOrEqual(Math.round(f.width - sizes.w) - 2)
    expect(p.y).toBeGreaterThanOrEqual(Math.round(f.height - sizes.h) - 2)
  })

  test("no sideways overflow", async ({ page }) => {
    for (const width of [1440, 1024]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto("/gallery")
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  })
})

test.describe("with reduced motion", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test("the grid stays", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/gallery")
    await expect(grid(page)).toBeVisible()
    await expect(frame(page)).toBeHidden()
  })
})

test.describe("on a phone", () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["iPhone 13"]
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test("the grid stays", async ({ page }) => {
    await page.goto("/gallery")
    await expect(grid(page)).toBeVisible()
    await expect(frame(page)).toBeHidden()
  })
})
