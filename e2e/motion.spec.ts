import { expect, test, type Page } from "@playwright/test"

// Snappiness budgets: native scrolling, and motion that finishes quickly
// enough that nobody waits on it.

test("scrolling is native: no smooth-scroll library takes over the wheel", async ({ page }) => {
  await page.goto("/")
  await page.waitForTimeout(1000)
  const hijacked = await page.evaluate(
    () => "__lenis" in window || document.documentElement.classList.contains("lenis"),
  )
  expect(hijacked).toBe(false)
})

test("the hero's landing takes under 0.9s from first frame to last", async ({ page }) => {
  await page.goto("/")
  // The motion's own length (delay + duration of its last animation), so page
  // load time can't make this flaky.
  const length = await page.evaluate(() => {
    const hero = document.querySelector("#hero")!
    return Math.max(
      ...document
        .getAnimations()
        .filter((a) => {
          const target = (a.effect as KeyframeEffect | null)?.target
          return target instanceof Element && hero.contains(target)
        })
        .map((a) => Number(a.effect!.getComputedTiming().endTime)),
    )
  })
  expect(length).toBeGreaterThan(0)
  expect(length).toBeLessThan(900)
})

test("a block scrolled into view has landed within 0.75s", async ({ page }) => {
  await page.goto("/")
  await page.waitForTimeout(800)
  const rows = page.locator(".work-row")
  const fourth = rows.nth(Math.min(3, (await rows.count()) - 1))
  // Bring the fourth row's top into view, instantly, and time it (stagger
  // included) until it is fully opaque and in place.
  const elapsed = await fourth.evaluate(async (row) => {
    window.scrollTo({ top: row.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.6, behavior: "instant" })
    const start = performance.now()
    return new Promise<number>((resolve) => {
      const check = () => {
        const style = getComputedStyle(row)
        if (row.hasAttribute("data-settled") && style.opacity === "1" && style.transform === "none") {
          resolve(performance.now() - start)
        } else if (performance.now() - start > 3000) resolve(Infinity)
        else requestAnimationFrame(check)
      }
      requestAnimationFrame(check)
    })
  })
  // ~0.5s of motion (stagger + transition) plus the observer's ~0.15s;
  // the old timings took ~1.1s.
  expect(elapsed).toBeLessThan(750)
})

// The page cross-fade is for route changes. Anything else that starts one
// (a lazy island revealing through Suspense inside the layout's
// <ViewTransition>) blanks the whole page for a frame and fades it back in.
for (const path of ["/", "/work/citizen-safety"]) {
  test(`loading ${path} and reading to the end starts no page cross-fade`, async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __transitions: number }
      w.__transitions = 0
      const start = Document.prototype.startViewTransition
      if (!start) return
      Document.prototype.startViewTransition = function (...args: Parameters<typeof start>) {
        w.__transitions++
        return start.apply(this, args)
      }
    })
    await page.goto(path)
    // Long enough for idle-loaded islands (the hero's live sheet, charts).
    await page.waitForTimeout(2500)
    const height = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y < height; y += 600) {
      await page.mouse.wheel(0, 600)
      await page.waitForTimeout(60)
    }
    await page.waitForTimeout(1500)
    expect(await page.evaluate(() => (window as unknown as { __transitions: number }).__transitions)).toBe(0)
  })
}

// Every view-transition rule's duration and delay, and the ink panel's
// colour (the wipe's moving layer).
async function transitionRules(page: Page) {
  return page.evaluate(() => {
    const timings: { duration: string; delay: string }[] = []
    let ink = ""
    const walk = (rules: CSSRuleList) => {
      for (const rule of Array.from(rules)) {
        if ("cssRules" in rule && (rule as CSSGroupingRule).cssRules) walk((rule as CSSGroupingRule).cssRules)
        if (!(rule instanceof CSSStyleRule)) continue
        if (rule.selectorText.trim() === "::view-transition-group(ink-wipe)" && rule.style.backgroundColor) ink = rule.style.backgroundColor
        if (rule.selectorText.includes("::view-transition-") && rule.style.animationDuration) {
          timings.push({ duration: rule.style.animationDuration, delay: rule.style.animationDelay || "0s" })
        }
      }
    }
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        walk(sheet.cssRules)
      } catch {}
    }
    return { timings, ink }
  })
}

const toMs = (d: string) => {
  const match = /^([\d.]+)(ms|s)$/.exec(d)
  expect(match, `view-transition time "${d}"`).not.toBeNull()
  return parseFloat(match![1]) * (match![2] === "s" ? 1000 : 1)
}

for (const colorScheme of ["light", "dark"] as const) test.describe(colorScheme, () => {
  test.use({ colorScheme })
  test("page transitions finish within 0.7s, and the wipe is ink", async ({ page }) => {
    await page.goto("/")
    const { timings, ink } = await transitionRules(page)
    // "auto" is the reduced-motion rule switching the animation off; anything
    // else must finish, delay included, within the budget.
    const timed = timings.filter((t) => t.duration !== "auto")
    expect(timed.length).toBeGreaterThan(0)
    for (const t of timed) expect(toMs(t.duration) + toMs(t.delay)).toBeLessThanOrEqual(700)
    // The same near-black in both themes: no light flash in dark mode.
    expect(ink).toBe("rgb(16, 16, 16)")
  })
})

test("scrolling straight after load is never pulled back to the top", async ({ page }) => {
  await page.goto("/")
  await page.mouse.move(640, 400)
  await page.mouse.wheel(0, 900)
  await page.waitForTimeout(1200)
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(400)
})

test("an anchor link lands its section just below the nav", async ({ page }) => {
  await page.goto("/")
  await page.waitForTimeout(800)
  await page.getByRole("link", { name: "View selected work" }).first().click()
  await expect
    .poll(async () => page.evaluate(() => Math.round(document.getElementById("work")!.getBoundingClientRect().top)), {
      timeout: 4000,
    })
    .toBeGreaterThanOrEqual(0)
  await page.waitForTimeout(1500)
  const top = await page.evaluate(() => document.getElementById("work")!.getBoundingClientRect().top)
  expect(top).toBeGreaterThanOrEqual(0)
  expect(top).toBeLessThan(140)
})

// Opening or leaving a study keeps the frame morph and a quick fade; the ink
// wipe is for moving between sections. nav-kind.tsx marks the former.
const navKind = (page: Page) => page.evaluate(() => document.documentElement.dataset.nav)

test.describe("which page changes wipe", () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test("opening a study is marked so it keeps the morph, and the mark clears", async ({ page }) => {
    await page.goto("/")
    await page.locator("[data-work-deck] a[href^='/work/']").first().click()
    expect(await navKind(page)).toBe("study")
    await page.waitForURL(/\/work\//)
    await page.waitForTimeout(900)
    expect(await navKind(page)).toBeUndefined()
  })

  test("on a slow connection the mark holds until the study arrives", async ({ page }) => {
    await page.goto("/")
    await page.waitForTimeout(800)
    // Hold every request for the study's data for 1.5s.
    await page.route(/\/work\/white-label-rfp/, async (route) => {
      await new Promise((r) => setTimeout(r, 1500))
      await route.continue()
    })
    await page.locator("[data-work-deck] a[href='/work/white-label-rfp']").first().click()
    await page.waitForTimeout(1200)
    expect(await navKind(page)).toBe("study")
    await page.waitForURL(/\/work\//)
    await expect.poll(() => navKind(page), { timeout: 2000 }).toBeUndefined()
  })

  test("going back from a study is marked too", async ({ page }) => {
    await page.goto("/")
    await page.locator("[data-work-deck] a[href^='/work/']").first().click()
    await page.waitForURL(/\/work\//)
    await page.waitForTimeout(1000)
    await page.goBack()
    await expect.poll(() => navKind(page), { timeout: 100 }).toBe("study")
  })

  // The wipe as seen: paused at moments in the transition, the ink layer is
  // a screen-sized panel below the screen, then covering it, then lifting
  // off the top; and the page itself is one screen-sized snapshot (root),
  // so a visitor scrolled down sees no jump before the ink arrives.
  test("from partway down, the ink rises over the screen, then lifts off it", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "reads view-transition animations through document.getAnimations()")
    await page.goto("/")
    await page.waitForTimeout(800)
    await page.evaluate(() => scrollTo(0, 1500))
    await page.waitForTimeout(400)
    await page.locator("header a", { hasText: "Gallery" }).first().click()
    await page.waitForFunction(() =>
      document.getAnimations().some((a) => (a.effect as KeyframeEffect | null)?.pseudoElement?.includes("ink-wipe")),
    )
    const at = (ms: number) =>
      page.evaluate((ms) => {
        const vt = document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.pseudoElement)
        for (const a of vt) {
          a.pause()
          a.currentTime = ms
        }
        const m = new DOMMatrix(getComputedStyle(document.documentElement, "::view-transition-group(ink-wipe)").transform)
        const names = vt.map((a) => /\(([^)]+)\)/.exec((a.effect as KeyframeEffect).pseudoElement!)![1])
        return { y: m.m42 / innerHeight, names: [...new Set(names)] }
      }, ms)
    const start = await at(0)
    expect(start.y).toBeGreaterThan(0.95)
    const rising = await at(130)
    expect(rising.y).toBeGreaterThan(0.05)
    expect(rising.y).toBeLessThan(0.95)
    expect((await at(260)).y).toBeCloseTo(0, 1)
    const lifting = await at(420)
    expect(lifting.y).toBeLessThan(-0.05)
    expect(lifting.y).toBeGreaterThan(-0.95)
    // Only screen-sized layers take part: no page-tall snapshot to jump.
    for (const n of start.names) expect(["root", "ink-wipe", "site-nav", "site-nav-bar"]).toContain(n)
  })

  test("section links are not marked", async ({ page }) => {
    await page.goto("/")
    await page.locator("header a", { hasText: "Gallery" }).first().click()
    expect(await navKind(page)).toBeUndefined()
    await page.waitForURL(/\/gallery/)
  })
})
