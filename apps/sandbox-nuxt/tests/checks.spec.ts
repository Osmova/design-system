// The checks the gates rely on, fed planted faults (Sol r1 on the P5b foundation): an expectation
// that asserts nothing, an unknown property or a bad expression, a skin class erased only in one
// variant combination or through `base`, and a token read the compiled-CSS scan could skip.
import { realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { mergeSkins, odsTwMergeConfig, type NuxtUiSkin } from '@osmova/design-system/nuxt-ui'
import { ODS } from '../playwright.config'
import { compiledReads, coexistence } from './skin-checks'
import { installHelpers, paintedShadow, read, seed } from './support'
import { CASES } from './tier1/cases'
import { componentResult, problems, verify } from './tier1/check'
import { expectations as defaultExpectations } from './tier1/expect/default'
import { expectations as shadcnExpectations } from './tier1/expect/shadcn'

const manifest = new Set<string>(JSON.parse(read('@osmova/design-system/tokens.json')).tokens.map((t: { name: string }) => t.name))

test('shadow comparisons keep even a one-pixel ring or lift', () => {
  const empty = 'rgb(0, 0, 0) 0px 0px 0px 0px inset'
  expect(paintedShadow(empty)).toBe('none')
  for (const layer of ['rgb(0, 0, 0) 0px 0px 0px 1px inset', 'rgb(0, 0, 0) 0px 1px 0px 0px']) {
    expect(paintedShadow(`${empty}, ${layer}, ${empty}`)).toBe(layer)
  }
})

test('an expectation that asserts nothing is a problem, and a case without assertions never passes', () => {
  expect.soft(problems({ 'button/primary': {} }, CASES, manifest).join('\n')).toMatch(/button\/primary: no assertion/)
  expect.soft(componentResult([], [{ failures: [], assertions: 0 }])).toBe('fail')
  expect.soft(componentResult([], [{ failures: [], assertions: 1 }])).toBe('pass')
})

test('unknown properties, malformed expressions, non-manifest tokens and stale case ids are problems', () => {
  const found = problems({
    'button/primary': { 'colr': 'red' },
    'button/sm': { 'color~': 'var(--ods-color-primary)' },
    'button/lg': { 'background-color': 'var(--ods-not-a-token)' },
    'button/neutral': { 'background-color': 'var(--ods-color-primary' },
    'button/outline': { 'background-color': '' },
    'button/gone': { 'color': 'red' },
  }, CASES, manifest).join('\n')
  expect.soft(found).toMatch(/button\/primary: colr is not a supported property/)
  expect.soft(found).toMatch(/button\/sm: color~ /)
  expect.soft(found).toMatch(/button\/lg: --ods-not-a-token is not a manifest token/)
  expect.soft(found).toMatch(/button\/neutral: .*unbalanced/)
  expect.soft(found).toMatch(/button\/outline: .*empty expression/)
  expect.soft(found).toMatch(/button\/gone: not a Tier 1 case/)
})

test('the shipped expectation files have no problems', () => {
  expect.soft(problems(defaultExpectations, CASES, manifest)).toEqual([])
  expect.soft(problems(shadcnExpectations, CASES, manifest)).toEqual([])
})

test('verify refuses what the page cannot compute and counts what it compares', async ({ page }) => {
  await seed(page, ODS, { variant: 'default', mode: 'light' })
  await page.goto('/tier1', { waitUntil: 'networkidle' })
  await installHelpers(page)
  const button = page.locator('#t1-button')
  const ok = await verify(button, { 'background-color': 'var(--ods-color-primary)' })
  expect.soft(ok).toEqual({ failures: [], assertions: 1 })
  for (const bad of [
    { 'colr': 'red' },
    { 'background-color': 'not a colour' },
    { 'background-color': 'var(--ods-not-a-token)' },
    { 'box-shadow~': 'not-a-colour' },
  ]) {
    expect.soft((await verify(button, bad)).failures.length, JSON.stringify(bad)).toBeGreaterThan(0)
  }
  // Valid to the parser, invalid once var() is substituted: the probe computes its inherited or
  // initial value. Each is aimed at an element that shows exactly that value, so only a validity
  // check can fail it (review A-M1).
  for (const [selector, bad] of [
    ['#t1-button-ghost', { 'background-color': 'var(--ods-space-md)' }],
    ['body', { 'color': 'var(--ods-color-primary) 1px' }],
    ['#t1-button', { 'box-shadow': 'var(--ods-button-elevated-shadow-hover)' }],
  ] as const) {
    expect.soft((await verify(page.locator(selector).first(), bad)).failures.length, `${selector} ${JSON.stringify(bad)}`).toBeGreaterThan(0)
  }
})

async function tools() {
  const nuxtUi = join(realpathSync('node_modules/@nuxt/ui'), 'package.json')
  const require = createRequire(nuxtUi)
  const { createTV } = await import(require.resolve('tailwind-variants'))
  return { tv: createTV({ twMergeConfig: odsTwMergeConfig }), mergeSkins, theme: async (name: string) => (await import(join(process.cwd(), `.nuxt/ui/${name}.ts`))).default }
}

test('coexistence sees a class erased through base or in one variant value only', async () => {
  const pair = (a: NuxtUiSkin['ui'], b: NuxtUiSkin['ui']): NuxtUiSkin[] => [{ variant: 'default', ui: a }, { variant: 'shadcn', ui: b }]
  const t = await tools()
  // Top-level base: the base slot of a slotted component.
  const base = await coexistence(pair({ badge: { base: 'tracking-[1px]' } }, { badge: { slots: { base: 'tracking-[2px]' } } }), t)
  expect.soft(base.erased.join('\n')).toMatch(/default badge\.base .*: tracking-\[1px\]/)
  // Exclusive values: both skins agree on md, they collide on sm only.
  const sizes = await coexistence(pair(
    { badge: { variants: { size: { sm: { base: 'h-[1px]' }, md: { base: 'h-[2px]' } } } } },
    { badge: { variants: { size: { sm: { base: 'h-[3px]' }, md: { base: 'h-[2px]' } } } } },
  ), t)
  expect.soft(sizes.erased.join('\n')).toMatch(/default badge\.base .*size.*sm.*: h-\[1px\]/)
  // A boolean variant Nuxt UI defines only as `true` (Input's highlight): its absent state is a
  // rendering too. Both skins share a highlight compound and collide on base (review A-M2).
  const highlight = [{ highlight: true, class: { base: 'tracking-[5px]' } }]
  const absent = await coexistence(pair(
    { input: { slots: { base: 'tracking-[1px]' }, compoundVariants: highlight } },
    { input: { slots: { base: 'tracking-[2px]' }, compoundVariants: highlight } },
  ), t)
  expect.soft(absent.erased.join('\n')).toMatch(/default input\.base .*: tracking-\[1px\]/)
})

test('the compiled scan reads var() with spaces, comments and nesting, and the skins\' variable scopes', () => {
  const css = [
    '@layer theme{:where([data-ods-variant=default]){--_ods-nx-badge-radius:var( --ods-missing-a)}}',
    '.skin-x{color:var(/* c */--ods-missing-b);background:var(\n--ods-missing-c)}',
    '.skin-y{&:hover{@media (hover:hover){color:var(--ods-missing-d)}}}',
    '.other{color:var(--ods-not-read)}',
  ].join('\n')
  const { reads } = compiledReads(css, new Set(['skin-x', 'skin-y']), [])
  for (const name of ['--ods-missing-a', '--ods-missing-b', '--ods-missing-c', '--ods-missing-d']) expect.soft([...reads], name).toContain(name)
  expect.soft([...reads]).not.toContain('--ods-not-read')
})
