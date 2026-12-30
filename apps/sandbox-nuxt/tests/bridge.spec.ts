// Theme level: the --ui-* bridge on all 8 variants x light/dark, switched at runtime without reload.
import { expect, test } from '@playwright/test'
import { CONTROL, ODS } from '../playwright.config'
import { SKINS as merged } from '../app/skins/merged'
import { ROLES, SCHEMES, VARIANTS, bridgePairs, collect, diff, evidence, installHelpers, seed, snapshot, switchTo } from './support'

const pairs = bridgePairs()
// Zen's own muted text, a step above dimmed, and accented border, a step above the default one (the edges of its controls are set on them, not here).
const ZEN: Record<string, string> = {
  '--ui-text-muted': 'color-mix(in srgb, var(--ods-text), var(--ods-text-muted))',
  '--ui-border-accented': 'color-mix(in srgb, var(--ods-border), var(--ods-stroke-strong) 40%)',
}
const pairsOf = (variant: string) => pairs.map(([name, expr]): [string, string] => [name, (variant === 'zen' && ZEN[name]) || expr])
// Rendered Nuxt UI parts that read a bridged variable at theme level: every variant whose skin does
// not skin that component (the skin's own gates cover it there).
const SKINS: Record<string, { ui: Record<string, unknown> }> = Object.fromEntries(merged.map((skin) => [skin.variant, skin]))
const skinned = (variant: string, component: string) => Boolean(SKINS[variant]?.ui[component])
const COMPONENT: Record<string, string> = { btn: 'button', badge: 'badge', card: 'card', alert: 'alert' }
const PAINT = [
  ['body', 'background-color', '--ui-bg'],
  ['body', 'color', '--ui-text'],
  ['#btn-info', 'background-color', '--ui-info'],
  ['#btn-info', 'color', '--ui-text-inverted'],
  ['#btn-neutral', 'background-color', '--ui-bg-inverted'],
  ['#btn-outline', 'color', '--ui-primary'],
  ['#btn-link', 'color', '--ui-primary'],
  ['#badge-error', 'background-color', '--ui-error'],
  ['#card', 'background-color', '--ui-bg'],
  ['#alert-error', 'color', '--ui-error'],
] as const

/** The bridge alone, on the control build: Nuxt UI's own classes, no skin, no ODS Tailwind theme. */
test('without a skin, every variant paints Nuxt UI parts from the bridged variables', async ({ page }) => {
  const failures: string[] = []
  for (const variant of VARIANTS) for (const mode of SCHEMES) {
    await seed(page, CONTROL, { variant, mode })
    await page.goto(`${CONTROL}/`, { waitUntil: 'networkidle' })
    await installHelpers(page)
    expect(await page.evaluate(() => [document.documentElement.dataset.odsVariant, document.documentElement.dataset.odsScheme])).toEqual([variant, mode])
    failures.push(...await page.evaluate(([paint, at]) => {
      const { ods } = window as any
      const out = paint.filter(([selector, prop, name]) => !ods.same(getComputedStyle(document.querySelector(selector)!).getPropertyValue(prop), ods.resolve(`var(${name})`))).map(([selector, prop]) => `${at} ${selector} ${prop}`)
      const radius = parseFloat(getComputedStyle(document.querySelector('#btn-outline')!).borderTopLeftRadius)
      if (Math.abs(radius - ods.length('var(--ods-radius-control)')) > 0.5) out.push(`${at} button radius ${radius}`)
      return out
    }, [PAINT, `${variant}/${mode}`] as const))
  }
  expect(failures).toEqual([])
})

test('the bridge computes every --ui-* from its ODS token on 8 variants x 2 schemes, switched without reload', async ({ page }) => {
  expect(pairs.length).toBe(22)
  await seed(page, ODS, null)
  const messages = collect(page)
  await page.goto('/')
  await installHelpers(page)
  await page.evaluate(() => { (window as any).__loaded = performance.timeOrigin })
  const report: Record<string, unknown> = {}
  for (const variant of VARIANTS) {
    for (const scheme of SCHEMES) {
      await switchTo(page, variant, scheme)
      const result = await page.evaluate(([pairs, paint, roles, scheme, buttonSkinned]) => {
        const { ods } = window as any
        const html = getComputedStyle(document.documentElement)
        const failures: string[] = []
        for (const [name, expr] of pairs) {
          if (name === '--ui-radius') {
            if (Math.abs(ods.length(`var(${name})`) - ods.length(expr)) > 0.01) failures.push(name)
          } else if (!ods.same(ods.resolve(`var(${name})`), ods.resolve(expr))) failures.push(`${name} ${ods.resolve(`var(${name})`)} != ${ods.resolve(expr)}`)
        }
        for (const [selector, prop, name] of paint) {
          const el = document.querySelector(selector)
          if (!el) { failures.push(`${selector} missing`); continue }
          if (!ods.same(getComputedStyle(el).getPropertyValue(prop), ods.resolve(`var(${name})`))) failures.push(`${selector} ${prop}`)
        }
        const radius = parseFloat(getComputedStyle(document.querySelector('#btn-outline')!).borderTopLeftRadius)
        if (!buttonSkinned && Math.abs(radius - ods.length('var(--ods-radius-control)')) > 0.5) failures.push(`button radius ${radius}`)
        if (html.colorScheme !== scheme || getComputedStyle(document.body).colorScheme !== scheme) failures.push('color-scheme')
        if (document.documentElement.classList.contains('dark') !== (scheme === 'dark')) failures.push('.dark')
        const contrast = {
          text: ods.contrast('var(--ui-text)', 'var(--ui-bg)'),
          highlighted: ods.contrast('var(--ui-text-highlighted)', 'var(--ui-bg)'),
          muted: ods.contrast('var(--ui-text-muted)', 'var(--ui-bg)'),
          inverted: ods.contrast('var(--ui-text-inverted)', 'var(--ui-bg-inverted)'),
          ...Object.fromEntries(roles.flatMap((r) => [[`${r} text`, ods.contrast(`var(--ui-${r})`, 'var(--ui-bg)')], [`${r} fill`, ods.contrast('var(--ui-text-inverted)', `var(--ui-${r})`)]])),
        }
        const fills = new Set(roles.map((r) => ods.resolve(`var(--ui-${r})`))).size
        return { failures, contrast, fills, bg: ods.resolve('var(--ui-bg)'), muted: ods.resolve('var(--ui-bg-muted)'), elevated: ods.resolve('var(--ui-bg-elevated)') }
      }, [pairsOf(variant), PAINT.filter(([sel]) => !skinned(variant, COMPONENT[sel.slice(1).split('-')[0]] ?? '')), ROLES, scheme, skinned(variant, 'button')] as const)
      report[`${variant}/${scheme}`] = result
      expect(result.failures, `${variant}/${scheme}`).toEqual([])
      // ink is `none` on Nuxt UI (decision 15): measured and reported, not gated.
      if (variant !== 'ink') {
        for (const [pair, ratio] of Object.entries(result.contrast)) {
          if (pair !== 'muted') expect(ratio, `${variant}/${scheme} ${pair}`).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  }
  expect(await page.evaluate(() => (window as any).__loaded === performance.timeOrigin)).toBe(true)
  expect(messages).toEqual([])
  const ink = report['ink/light'] as { fills: number }
  test.info().annotations.push({ type: 'ink', description: `distinct role fills on ink light: ${ink.fills}` })
  evidence('bridge-report.json', JSON.stringify(report, null, 2))
})

test('the bridge changes no computed value except through the bridged variables', async ({ page }) => {
  // Ink and zen on the control build, without their skins.
  for (const [variant, scheme, origin] of [['default', 'light', ODS], ['shadcn', 'dark', ODS], ['term', 'light', ODS], ['glass', 'dark', ODS], ['ink', 'light', CONTROL], ['zen', 'dark', CONTROL]] as const) {
    await seed(page, origin, { variant, mode: scheme })
    await page.goto(`${origin}/`, { waitUntil: 'networkidle' })
    const bridged = await snapshot(page, '#tier1')
    // Remove the bridge rules, then apply the same --ui-* values inline: everything must match again.
    const changed = await page.evaluate((names) => {
      const style = getComputedStyle(document.documentElement)
      const values = Object.fromEntries(names.map((n) => [n, style.getPropertyValue(n)]))
      let removed = 0
      const strip = (rules: CSSRuleList) => {
        for (let i = rules.length - 1; i >= 0; i--) {
          const rule = rules[i] as CSSStyleRule & CSSGroupingRule
          if (rule.selectorText?.startsWith('html[data-ods-variant]')) { (rule.parentRule as CSSGroupingRule ?? rule.parentStyleSheet)!.deleteRule(i); removed++ }
          else if (rule.cssRules) strip(rule.cssRules)
        }
      }
      for (const sheet of document.styleSheets) strip(sheet.cssRules)
      return { values, removed }
    }, pairs.map(([n]) => n))
    expect(changed.removed, `${variant}/${scheme}`).toBeGreaterThanOrEqual(1)
    const unbridged = await snapshot(page, '#tier1')
    expect(diff(bridged, unbridged).length, `${variant}/${scheme}: removing the bridge must change paint`).toBeGreaterThan(0)
    await page.evaluate((values) => { for (const [n, v] of Object.entries(values)) document.documentElement.style.setProperty(n, v) }, changed.values)
    expect(diff(bridged, await snapshot(page, '#tier1')), `${variant}/${scheme}`).toEqual([])
  }
})

test('the ODS Tailwind theme and the skins change no Nuxt UI value on theme-level variants', async ({ browser }) => {
  const [ods, control] = await Promise.all([browser.newPage(), browser.newPage()])
  const report: Record<string, string[]> = {}
  const theme = (v: string) => !Object.keys(SKINS[v]?.ui ?? {}).length
  for (const variant of ['win', 'one', 'term', 'zen', 'glass', 'shadcn', 'default'] as const) {
    for (const scheme of SCHEMES) {
      const snaps = await Promise.all([[ods, ODS], [control, CONTROL]].map(async ([page, origin]) => {
        const p = page as typeof ods
        await seed(p, origin as string, { variant, mode: scheme })
        await p.goto(`${origin}/`, { waitUntil: 'networkidle' })
        // The variant's own font is intended; its installed metrics must not decide the heights.
        await p.evaluate(() => { document.body.style.fontFamily = 'sans-serif' })
        expect(await p.locator('#btn-loading').evaluate((el) => getComputedStyle(el).fontFamily)).toBe('sans-serif')
        return snapshot(p, '#tier1')
      }))
      report[`${variant}/${scheme}`] = diff(snaps[0], snaps[1])
    }
  }
  await Promise.all([ods.close(), control.close()])
  evidence('control-diff.json', JSON.stringify(report, null, 2))
  for (const [state, lines] of Object.entries(report)) if (theme(state.split('/')[0])) expect(lines, state).toEqual([])
  // Positive control: a skinned variant differs (its own gates are the Tier 1 harness).
  for (const scheme of SCHEMES) {
    expect(report[`default/${scheme}`].some((l) => />button:\d+ height: /.test(l)), `default/${scheme} skinned heights`).toBe(true)
  }
})
