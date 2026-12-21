// Focus indicators (WCAG 2.2 SC 1.4.11): on every variant (skinned or theme-level) and scheme, each
// Tier 1 control focused from the keyboard shows an indicator of at least 3:1 against the page.
// The indicator is what focus adds: the outline, or a box-shadow layer absent at rest (a ring that
// appears or grows; zero-size layers excluded), its colour composited over the page under the control.
import { type Page, expect, test } from '@playwright/test'
import { ODS } from '../playwright.config'
import { SCHEMES, VARIANTS, evidence, installHelpers, seed, settle, switchTo } from './support'

const CONTROLS: Record<string, string> = {
  'button-primary': '#t1-button',
  'button-neutral': '#t1-button-neutral',
  'button-outline': '#t1-button-outline',
  'button-soft': '#t1-button-soft',
  'button-ghost': '#t1-button-ghost',
  'button-neutral-outline': '#t1-button-neutral-outline',
  'button-neutral-ghost': '#t1-button-neutral-ghost',
  'input': '#t1-input',
  'textarea': '#t1-textarea',
  'select': '#t1-select',
  'checkbox': '#t1-checkbox',
  'radio': '#t1-radio [data-slot=base]',
  'switch': '#t1-switch',
  'tab': '#t1-tabs [data-slot=trigger]',
}

/** Paints of the element's outline and box-shadow, and the opaque page colour under it. */
const paints = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => {
  const { ods } = window as any
  const cs = getComputedStyle(el)
  const out: string[] = []
  if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) out.push(`outline ${cs.outlineColor}`)
  // Each shadow layer whole (a ring that only grows on focus is an indicator too), keyed by its colour.
  let depth = 0
  let layer = ''
  for (const ch of cs.boxShadow === 'none' ? '' : `${cs.boxShadow},`) {
    if (ch === ',' && depth === 0) {
      const colour = /(?:rgba?|oklab|oklch|lab|lch|hsla?|color)\([^()]*\)/.exec(layer)?.[0]
      if (colour && !/^\s*-?[\d.]+px\s+-?[\d.]+px\s+0px\s+0px/.test(layer.replace(colour, '').trim())) out.push(`shadow ${colour} | ${layer.trim()}`)
      layer = ''
      continue
    }
    depth += ch === '(' ? 1 : ch === ')' ? -1 : 0
    layer += ch
  }
  const over = (top: number[], under: number[]) => under.map((v, i) => Math.round(top[i] * (top[3] / 255) + v * (1 - top[3] / 255)))
  const layers: number[][] = []
  for (let n: Element | null = el.parentElement; n; n = n.parentElement) {
    const c = ods.rgba(getComputedStyle(n).backgroundColor)
    if (c[3] > 0) layers.push(c)
    if (c[3] === 255) break
  }
  const under = layers.reduceRight((acc, c) => over(c, acc), [255, 255, 255])
  return { paints: out, page: `rgb(${under.join(' ')})` }
})

test('every focused Tier 1 control shows a 3:1 indicator against the page, on every variant and scheme', async ({ page }) => {
  await seed(page, ODS, null)
  await page.goto('/tier1', { waitUntil: 'networkidle' })
  await installHelpers(page)
  const report: Record<string, Record<string, unknown>> = {}
  for (const variant of VARIANTS) {
    for (const scheme of SCHEMES) {
      await switchTo(page, variant, scheme)
      for (const [name, selector] of Object.entries(CONTROLS)) {
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
        await page.mouse.move(0, 0)
        await settle(page)
        const rest = await paints(page, selector)
        await page.keyboard.press('Shift')
        await page.locator(selector).first().focus()
        await settle(page)
        expect(await page.locator(selector).first().evaluate((el) => el.matches(':focus-visible')), `${name} focus-visible`).toBe(true)
        const focused = await paints(page, selector)
        const added = focused.paints.filter((p) => !rest.paints.includes(p))
        const ratios = await page.evaluate(([list, under]) => list.map((p) => (window as any).ods.contrast(p.replace(/^\w+ /, '').replace(/ \|.*$/, ''), under)), [added, focused.page] as const)
        const ratio = ratios.length ? Math.max(...ratios) : 0
        ;(report[`${variant}/${scheme}`] ??= {})[name] = { ratio, added, page: focused.page }
        expect.soft(ratio, `${variant}/${scheme} ${name}: focus indicator ${added.join(', ') || 'none'} on ${focused.page}`).toBeGreaterThanOrEqual(3)
      }
    }
  }
  evidence('focus-indicators.json', JSON.stringify(report, null, 2))
})
