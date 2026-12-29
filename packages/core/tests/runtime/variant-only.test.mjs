// The base file plus variant-only files must resolve every token like tokens.css, in any import order.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { VARIANTS, tokenNames } from '../../scripts/build-tokens.mjs'

const load = (entry) => readFileSync(fileURLToPath(import.meta.resolve(`@osmova/design-system/css${entry}`)), 'utf8')
const only = (variant) => load(`/variant-only/${variant}`)
const all = load('')
const names = [...tokenNames(all), ...tokenNames(all, '--_ods-'), 'color-scheme']
const PALETTES = {
  ink: ['black', 'navy'].map((ink) => ({ 'data-ods-ink': ink })),
  shadcn: ['gray', 'zinc', 'stone', 'slate'].flatMap((color) => [{}, { 'data-ods-shadcn-accent': 'blue' }].map((accent) => ({ 'data-ods-shadcn-base-color': color, ...accent }))),
}
const MEDIA = [[], [{ name: 'forced-colors', value: 'active' }], [{ name: 'prefers-contrast', value: 'more' }], [{ name: 'prefers-reduced-transparency', value: 'reduce' }]]

let browser
before(async () => { browser = await chromium.launch() })
after(() => browser?.close())

// Resolved tokens of <html> per variant (null: no marker), palette, scheme and media; `touch` for coarse pointers.
async function resolved(sheets, variants) {
  const out = {}
  for (const touch of [false, true]) {
    const context = await browser.newContext({ isMobile: touch, hasTouch: touch })
    const page = await context.newPage()
    await page.setContent(sheets.map((css) => `<style>${css}</style>`).join(''))
    const session = await context.newCDPSession(page)
    for (const features of touch ? [[]] : MEDIA) {
      await session.send('Emulation.setEmulatedMedia', { features })
      const states = variants.flatMap((variant) => [{}, ...(PALETTES[variant] ?? [])].flatMap((palette) => ['light', 'dark'].map((scheme) => (
        { ...(variant && { 'data-ods-variant': variant }), ...palette, 'data-ods-scheme': scheme }))))
      out[`${touch ? 'touch' : 'desktop'} ${JSON.stringify(features)}`] = await page.evaluate(([list, props]) => list.map((attrs) => {
        const html = document.documentElement
        for (const { name } of [...html.attributes]) html.removeAttribute(name)
        for (const [name, value] of Object.entries(attrs)) html.setAttribute(name, value)
        const style = getComputedStyle(html)
        return [JSON.stringify(attrs), Object.fromEntries(props.map((prop) => [prop, style.getPropertyValue(prop).trim()]))]
      }), [states, names])
    }
    await context.close()
  }
  return out
}

test('base + zen + ink resolve every token like tokens.css, in any order', async () => {
  const variants = [null, 'zen', 'ink']
  const expected = await resolved([all], variants)
  const [, zen] = expected['desktop []'].find(([state]) => state.includes('"zen"'))
  assert.ok(Object.values(zen).filter(Boolean).length > 450)
  const [base, a, b] = [load('/base'), only('zen'), only('ink')]
  for (const [label, sheets] of Object.entries({ 'zen, ink': [base, a, b], 'ink, zen': [base, b, a], 'base last': [b, a, base] })) {
    assert.deepEqual(await resolved(sheets, variants), expected, label)
  }
})

test('base + all variant-only files, in reverse order, resolve every token like tokens.css', async () => {
  const variants = [null, ...VARIANTS]
  assert.deepEqual(await resolved([load('/base'), ...VARIANTS.toReversed().map(only)], variants), await resolved([all], variants))
})

test('every variant has a variant-only export', () => {
  for (const variant of VARIANTS) assert.ok(existsSync(fileURLToPath(import.meta.resolve(`@osmova/design-system/css/variant-only/${variant}`))), variant)
})
