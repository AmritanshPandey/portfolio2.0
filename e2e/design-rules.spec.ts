import { expect, test } from "@playwright/test"

// Three rules from the design checklist (DESIGN.md §5):
// an arrow means a link leaves the site; labels above headings carry
// information, not bare numbers; content is there as printed, not faded in.

const leaves = (href: string | null) => !!href && /^(https?:|mailto:)|\.pdf$/.test(href)

for (const path of ["/", "/work/white-label-rfp", "/lab"]) {
  test(`${path}: only links that leave the site carry an arrow`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(path)
    const offenders = await page.locator("a, button").evaluateAll((els) =>
      els
        .filter((a) => /[↗→]/.test(a.textContent ?? "") || a.querySelector("svg[class*=arrow]"))
        .map((a) => ({ href: a.getAttribute("href"), target: (a as HTMLAnchorElement).target, text: (a.textContent ?? "").trim().slice(0, 40) })),
    )
    for (const o of offenders) expect(leaves(o.href) || o.target === "_blank", `${o.text} (${o.href})`).toBe(true)
  })
}

test("labels above headings are never a bare number on the work cards", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  // Labels drawn inside a study's picture belong to the picture, not the card.
  const labels = await page
    .locator("[data-work-deck] .ledger-label:not([data-work-picture] *), #explorations .ledger-label")
    .allInnerTexts()
  for (const l of labels) expect(l.trim(), l).not.toMatch(/^(E?\d{1,2})(\s|$)/)
})

test("content further down the page is there before it is scrolled to", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  await page.waitForTimeout(800)
  // Jump straight down: nothing is waiting to fade or rise in.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight * 0.55))
  const states = await page.locator("[data-settle]").evaluateAll((els) =>
    els
      .filter((el) => {
        const r = el.getBoundingClientRect()
        return r.top > 0 && r.bottom < innerHeight
      })
      .map((el) => {
        const cs = getComputedStyle(el)
        return { opacity: cs.opacity, transform: cs.transform }
      }),
  )
  expect(states.length).toBeGreaterThan(0)
  for (const s of states) {
    expect(s.opacity).toBe("1")
    expect(s.transform).toBe("none")
  }
})
