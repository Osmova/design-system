// The consumer contract (packages/core/docs/nuxt-ui-consumer.md) on a statically generated app:
// zen x light/dark, first paint from the bootstrap, Nuxt UI parts painted with the zen tokens.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { FIRST_FRAME, KEY, collect, installHelpers, seed, settle } from './support'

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
    if (html.lang !== 'en') failures.push(`lang=${html.lang}`)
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
  expect(ODS_FONT_NAMES(result.font), 'font-family stack').toEqual(ODS_FONT_NAMES(ZEN_FONT))
  expect(await page.evaluate(() => Math.round(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ods-radius-control'))))).toBe(zen['radius-control'].$value.value)
  // Figtree is provided by the app (@fontsource-variable/figtree) and actually used.
  expect(await page.evaluate(async () => {
    await document.fonts.ready
    return [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Figtree Variable' && f.status === 'loaded')
  }), 'Figtree Variable loaded').toBe(true)
}

const ODS_FONT_NAMES = (stack: string) => stack.split(',').map((s) => s.trim().replace(/^["']|["']$/g, ''))

test('the generated HTML runs the bootstrap before any stylesheet, carries no ODS marker, and holds the light state', async ({ request }) => {
  const html = await (await request.get('/')).text()
  expect(html).toMatch(/<script data-hid="ods-bootstrap">/)
  expect(html.indexOf('data-hid="ods-bootstrap"')).toBeLessThan(html.indexOf('<link rel="stylesheet"'))
  expect(html).toContain(`"variant":"zen","storageKey":"${KEY}","darkClass":"dark","allowedVariants":["zen"],"storageFallbacks":false}`)
  expect(html.match(/<html[^>]*>/)![0]).toMatch(/^<html\s+lang="en">$/)
  // Prerendered with the option defaults: content bound to useDesignSystem() shows light until hydration.
  expect(html).toMatch(/<output id="state"[^>]*data-scheme="light"[^>]*>zen\/light<\/output>/)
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
      expect(first.surface).toBe(zen[scheme]['surface-0'].$value)
      expect(first.uiBg, '--ui-bg bridged on the first frame').toBe(first.surface)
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
    expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), KEY)).toMatchObject({ mode: scheme, variant: 'zen' })
  }
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(origin)
  expect(messages).toEqual([])
})

// Shared origin (docs section 2): `storageFallbacks: false` never reads another app's `ods.theme`, and
// `allowedVariants: ['zen']` rejects a stored variant outside the list, both already in the bootstrap.
test('a record left by another ODS app under ods.theme: the first frame is zen, the record is untouched', async ({ page }) => {
  const other = { variant: 'shadcn', mode: 'dark' }
  await seed(page, other, 'light', 'ods.theme')
  const messages = collect(page)
  await page.addInitScript(FIRST_FRAME)
  await page.goto('/', { waitUntil: 'networkidle' })
  expect(await page.evaluate(() => (window as any).__first), 'the first frame is zen').toMatchObject({ variant: 'zen', scheme: 'light' })
  await expect(page.locator('#state')).toHaveText('zen/light')
  await check(page, 'light')
  const stored = await page.evaluate((key) => [localStorage.getItem(key), localStorage.getItem('ods.theme')], KEY)
  expect(stored[0], 'nothing written under the app key').toBeNull()
  expect(JSON.parse(stored[1]!), 'the other app\'s record is left alone').toEqual(other)
  expect(messages).toEqual([])
})

test('a stale variant under the app key: the first frame is zen, the stored mode applies', async ({ page }) => {
  const stale = { variant: 'glass', mode: 'dark' }
  await seed(page, stale, 'light')
  const messages = collect(page)
  await page.addInitScript(FIRST_FRAME)
  await page.goto('/', { waitUntil: 'networkidle' })
  expect(await page.evaluate(() => (window as any).__first), 'the first frame is zen').toMatchObject({ variant: 'zen', scheme: 'dark' })
  await expect(page.locator('#state')).toHaveText('zen/dark')
  await check(page, 'dark')
  expect(JSON.parse(await page.evaluate((key) => localStorage.getItem(key)!, KEY))).toEqual(stale)
  expect(messages).toEqual([])
})

// Known limit (docs section 12): the zen tokens sit in @layer ods.tokens, declared after Tailwind's
// layers, so an app override in @layer base or utilities loses; an unlayered rule wins.
test('app token overrides: @layer base and utilities lose to the zen tokens, an unlayered rule wins', async ({ page }) => {
  await seed(page, null, 'light')
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.addStyleTag({ content: [
    '@layer base { html[data-ods-variant=zen] { --ods-surface-0: rgb(255, 0, 0); } }',
    '@layer utilities { html[data-ods-variant=zen] { --ods-text-muted: rgb(0, 255, 0); } }',
    'html[data-ods-variant=zen] { --ods-text: rgb(0, 0, 255); }',
  ].join('\n') })
  const values = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement)
    return ['--ods-surface-0', '--ods-text-muted', '--ods-text'].map((n) => cs.getPropertyValue(n).trim())
  })
  expect(values).toEqual([zen.light['surface-0'].$value, zen.light['text-muted'].$value, 'rgb(0, 0, 255)'])
})
