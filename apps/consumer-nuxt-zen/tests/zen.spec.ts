// The consumer contract (packages/core/docs/nuxt-ui-consumer.md) on a statically generated app:
// zen x light/dark, first paint from the bootstrap, Nuxt UI parts painted with the zen tokens.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { FIRST_FRAME, collect, installHelpers, seed, settle } from './support'

type Scheme = 'light' | 'dark'
const SCHEMES: Scheme[] = ['light', 'dark']
// Source of the expected zen values: the token file inside the installed tarball.
const zen = JSON.parse(readFileSync('node_modules/@osmova/design-system/tokens/variants/zen.tokens.json', 'utf8')).zen.values
const ZEN_FONT = zen['font-family'].$value as string

// [selector, computed property, expected CSS expression]; the expressions are the ODS tokens the
// bridge maps each --ui-* to, resolved on a probe in the same document.
const PAINT = [
  ['body', 'background-color', 'var(--ods-surface-0)'],
  ['body', 'color', 'var(--ods-text)'],
  ['#button', 'background-color', 'var(--ods-fg-primary)'],
  ['#button', 'color', 'var(--ods-surface-0)'],
  ['#input', 'background-color', 'var(--ods-surface-0)'],
  ['#input', 'color', 'var(--ods-text-strong)'],
  ['#input', 'box-shadow', 'var(--ods-field-border)'],
  ['#input::placeholder', 'color', 'var(--ods-field-placeholder)'],
  ['#card', 'background-color', 'var(--ods-surface-0)'],
  ['#card', 'box-shadow', 'var(--ods-border)'],
  ['#card > :nth-child(2)', 'border-top-color', 'var(--ods-border)'],
] as const

async function check(page: Page, scheme: Scheme) {
  await settle(page)
  await installHelpers(page)
  const result = await page.evaluate(([paint, scheme, anchors]) => {
    const { ods } = window as any
    const failures: string[] = []
    const html = document.documentElement
    if (html.dataset.odsVariant !== 'zen') failures.push(`data-ods-variant=${html.dataset.odsVariant}`)
    if (html.dataset.odsScheme !== scheme) failures.push(`data-ods-scheme=${html.dataset.odsScheme}`)
    if (html.classList.contains('dark') !== (scheme === 'dark')) failures.push(`.dark=${html.classList.contains('dark')}`)
    if (getComputedStyle(html).colorScheme !== scheme) failures.push(`color-scheme=${getComputedStyle(html).colorScheme}`)
    // The tokens are zen's, not the :root fallbacks.
    for (const [expr, value] of anchors) if (!ods.same(ods.resolve(expr), value)) failures.push(`${expr} ${ods.resolve(expr)} != zen ${value}`)
    for (const [target, prop, expr] of paint) {
      const [selector, pseudo] = target.split('::')
      const el = document.querySelector(selector)
      if (!el) { failures.push(`${target} missing`); continue }
      const actual = getComputedStyle(el, pseudo ? `::${pseudo}` : null).getPropertyValue(prop)
      const expected = ods.resolve(expr)
      const ok = prop === 'box-shadow'
        ? (actual.match(/(rgba?|color|oklab|oklch|lab|lch)\([^)]*\)/g) ?? []).some((c) => ods.same(c, expected))
        : ods.same(actual, expected)
      if (!ok) failures.push(`${target} ${prop}: ${actual} != ${expr} (${expected})`)
    }
    // rounded-md on Button/Input = 1.5 x --ui-radius = --ods-radius-control.
    for (const selector of ['#button', '#input']) {
      const radius = parseFloat(getComputedStyle(document.querySelector(selector)!).borderTopLeftRadius)
      if (Math.abs(radius - ods.length('var(--ods-radius-control)')) > 0.5) failures.push(`${selector} radius ${radius}`)
    }
    return { failures, font: getComputedStyle(document.querySelector('#button')!).fontFamily }
  }, [PAINT, scheme, [
    ['var(--ods-surface-0)', zen[scheme]['surface-0'].$value],
    ['var(--ods-text-strong)', zen[scheme]['text-strong'].$value],
    ['var(--ods-border)', zen[scheme].border.$value],
  ]] as const)
  expect(result.failures, scheme).toEqual([])
  expect(ODS_FONT_NAMES(result.font)).toEqual(ODS_FONT_NAMES(ZEN_FONT))
  expect(await page.evaluate(() => Math.round(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ods-radius-control'))))).toBe(zen['radius-control'].$value.value)
  // Figtree is provided by the app (@fontsource-variable/figtree) and actually used.
  expect(await page.evaluate(async () => {
    await document.fonts.ready
    return [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Figtree Variable' && f.status === 'loaded')
  })).toBe(true)
}

const ODS_FONT_NAMES = (stack: string) => stack.split(',').map((s) => s.trim().replace(/^["']|["']$/g, ''))

test('the generated HTML runs the bootstrap before any stylesheet and carries no ODS marker', async ({ request }) => {
  const html = await (await request.get('/')).text()
  expect(html).toMatch(/<script data-hid="ods-bootstrap">/)
  expect(html.indexOf('data-hid="ods-bootstrap"')).toBeLessThan(html.indexOf('<link rel="stylesheet"'))
  expect(html).toContain('"variant":"zen","darkClass":"dark"')
  expect(html.match(/<html[^>]*>/)![0]).not.toContain('data-ods-')
})

for (const scheme of SCHEMES) {
  const other: Scheme = scheme === 'dark' ? 'light' : 'dark'
  for (const [name, record, os] of [
    ['system mode follows the OS', null, scheme],
    [`stored ${scheme} on a ${other} OS`, { mode: scheme }, other],
  ] as const) {
    test(`zen ${scheme}: ${name}; first paint, paint and hydration`, async ({ page }) => {
      await seed(page, record, os)
      const messages = collect(page)
      await page.addInitScript(FIRST_FRAME)
      await page.goto('/', { waitUntil: 'networkidle' })
      const first = await page.evaluate(() => (window as any).__first)
      expect(first).toMatchObject({ variant: 'zen', scheme, dark: scheme === 'dark', colorScheme: scheme })
      expect(first.uiBg).toBe(first.surface)
      await expect(page.locator('#state')).toHaveText(`zen/${scheme}`)
      await check(page, scheme)
      expect(messages).toEqual([])
    })
  }
}

test('zen: switching light -> dark -> light at runtime with useDesignSystem().set(), no reload', async ({ page }) => {
  await seed(page, null, 'light')
  const messages = collect(page)
  await page.goto('/', { waitUntil: 'networkidle' })
  const origin = await page.evaluate(() => performance.timeOrigin)
  for (const scheme of ['dark', 'light'] as const) {
    await page.click(`#m-${scheme}`)
    await expect(page.locator('#state')).toHaveText(`zen/${scheme}`)
    await check(page, scheme)
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ods.theme')!))).toMatchObject({ mode: scheme, variant: 'zen' })
  }
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(origin)
  expect(messages).toEqual([])
})
