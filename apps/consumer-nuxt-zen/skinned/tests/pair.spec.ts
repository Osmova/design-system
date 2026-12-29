// Zen and ink merged in one app: each looks as it does alone, and the variant switches without a reload.
import { expect, test, type Page } from '@playwright/test'
import { collect, seed, settle } from './support'

/** Computed paint and boxes of every element and pseudo-element, ids left out. */
const paint = async (page: Page) => {
  await settle(page)
  return page.evaluate(() => {
    const PROPS = ['color', 'background-color', 'background-image', 'border-image-source', 'border-top-width', 'border-top-style', 'border-top-color', 'border-radius', 'box-shadow', 'outline-style', 'opacity', 'padding', 'margin', 'gap', 'font-size', 'font-weight', 'line-height', 'width', 'height', 'min-height', 'display', 'position', 'overflow-x', 'translate', 'scale', 'top', 'left', 'text-decoration-line', 'z-index']
    const out: Record<string, string> = {}
    const walk = (el: Element, path: string) => {
      for (const pseudo of ['', '::before', '::after']) {
        const cs = getComputedStyle(el, pseudo || undefined)
        if (pseudo && cs.content === 'none') continue
        for (const p of pseudo ? [...PROPS, 'content', 'mask-image'] : PROPS) out[`${path}${pseudo} ${p}`] = cs.getPropertyValue(p)
      }
      ;[...el.children].forEach((child, i) => walk(child, `${path}>${(child as HTMLElement).dataset.slot ?? child.tagName.toLowerCase()}:${i}`))
    }
    walk(document.querySelector('#pair')!, 'pair')
    return out
  })
}
const diff = (a: Record<string, string>, b: Record<string, string>) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).map((k) => `${k}: ${a[k]} != ${b[k]}`)

const merge = async (page: Page, name: string) => {
  await page.click(`#merge-${name}`)
  await expect(page.locator('#merged')).toHaveText(name)
  await page.mouse.move(0, 0)
}

for (const scheme of ['light', 'dark'] as const) {
  test(`${scheme}: with both skins merged, zen and ink look as they do alone, after any number of switches`, async ({ page }) => {
    const messages = collect(page)
    await page.setViewportSize({ width: 1200, height: 1100 })
    await seed(page, { mode: scheme }, scheme)
    await page.goto('/pair', { waitUntil: 'networkidle' })
    const seen: Record<string, Record<string, string>> = {}
    for (const variant of ['zen', 'ink', 'zen', 'ink']) {
      await page.click(`#v-${variant}`)
      await expect(page.locator('html')).toHaveAttribute('data-ods-variant', variant)
      await merge(page, variant)
      const alone = await paint(page)
      await merge(page, 'both')
      const both = await paint(page)
      expect(Object.keys(both).length).toBeGreaterThan(5000)
      expect(diff(alone, both).slice(0, 20), `${variant}, alone != merged`).toEqual([])
      if (seen[variant]) expect(diff(seen[variant], both).slice(0, 20), `${variant}, second visit`).toEqual([])
      seen[variant] = both
    }
    expect(diff(seen.zen, seen.ink).length).toBeGreaterThan(100)
    expect(messages).toEqual([])
  })
}
