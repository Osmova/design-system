// Tier 1 harness: 18 components x {default, shadcn} x {light, dark} with interactive states driven
// for real, computed assertions against each skin's expectations, screenshots and receipts; theme-only
// (win) against the control build; default <-> shadcn <-> theme-only switched without reload.
import { type Locator, type Page, expect, test } from '@playwright/test'
import { CONTROL, ODS } from '../playwright.config'
import { COMPARED, evidence, installHelpers, seed, settle, switchTo } from './support'
import { CASES, STATE_CHECK, TIER1, type Tier1, type Tier1Case } from './tier1/cases'
import { expectations as defaultExpectations } from './tier1/expect/default'
import { expectations as shadcnExpectations } from './tier1/expect/shadcn'
import type { Expectations } from './tier1/expect/types'

const SKINS: Record<string, Expectations> = { default: defaultExpectations, shadcn: shadcnExpectations }
const SCHEMES = ['light', 'dark'] as const
const OPEN = '[data-state=open], [data-state=delayed-open], [data-state=instant-open]'

async function reset(page: Page) {
  if (await page.locator(OPEN).count()) await page.keyboard.press('Escape')
  await page.mouse.move(0, 0)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await expect(page.locator(OPEN)).toHaveCount(0)
  await settle(page)
}

/** Drives a case to its state and returns the measured element, after checking the state holds. */
async function drive(page: Page, c: Tier1Case): Promise<{ target: Locator, probes: number }> {
  await reset(page)
  if (c.open) {
    const trigger = page.locator(c.open.trigger)
    if (c.open.by === 'click') await trigger.click()
    else await trigger.hover()
    await expect(trigger, `${c.id}: opener open`).toHaveAttribute(c.open.by === 'click' ? 'aria-expanded' : 'data-state', c.open.by === 'click' ? 'true' : /open$/)
  }
  const all = page.locator(c.target)
  await expect(all.first(), `${c.id}: target`).toBeVisible()
  const probes = await all.count()
  const target = all.first()
  const on = c.on ? page.locator(c.on).first() : target
  if (c.state === 'hover') await target.hover()
  if (c.state === 'focus-visible') {
    await page.keyboard.press('Shift')
    await on.focus()
  }
  await settle(page)
  const check = STATE_CHECK[c.state]
  if (check) {
    expect(await on.evaluate((el, selector) => el.matches(selector), check), `${c.id}: state ${c.state}`).toBe(true)
  }
  return { target, probes }
}

const measure = (target: Locator) => target.evaluate((el, props) => {
  const cs = getComputedStyle(el)
  return Object.fromEntries(props.map((p) => [p, cs.getPropertyValue(p)]))
}, COMPARED)

/** Each expected CSS expression resolved on a probe in the same document, compared to the element. */
const verify = (target: Locator, expected: Record<string, string>) => target.evaluate((el, want) => {
  const { ods } = window as any
  const cs = getComputedStyle(el)
  const probe = document.createElement('div')
  probe.style.cssText = 'position:absolute;visibility:hidden;display:block;border-style:solid;outline-style:solid'
  document.body.append(probe)
  const failures: string[] = []
  for (const [key, expr] of Object.entries(want)) {
    // `prop~`: the computed value (a shadow list) must contain the colour `expr` resolves to.
    if (key.endsWith('~')) {
      probe.style.setProperty('color', expr)
      const colour = getComputedStyle(probe).color
      const got = cs.getPropertyValue(key.slice(0, -1))
      if (!got.includes(colour)) failures.push(`${key} ${got} lacks ${colour} (${expr})`)
      probe.style.removeProperty('color')
      continue
    }
    const prop = key
    probe.style.setProperty(prop, expr)
    const wanted = getComputedStyle(probe).getPropertyValue(prop)
    const got = cs.getPropertyValue(prop)
    const px = /^-?[\d.]+px$/
    const ok = /color$|^fill$|^stroke$/.test(prop) ? ods.same(got, wanted)
      : px.test(got) && px.test(wanted) ? Math.abs(parseFloat(got) - parseFloat(wanted)) <= 0.5
        : got === wanted
    if (!ok) failures.push(`${prop}: ${got} != ${wanted} (${expr})`)
    probe.style.removeProperty(prop)
  }
  probe.remove()
  return failures
}, expected)

const shotOf = (page: Page, c: Tier1Case, target: Locator) => (c.open ? target : page.locator(`[data-t1=${c.component}]`))
const file = (id: string) => id.replace('/', '--')

for (const variant of Object.keys(SKINS)) {
  for (const scheme of SCHEMES) {
    test.describe(`${variant} skin, ${scheme}`, () => {
      let page: Page
      test.beforeAll(async ({ browser }) => {
        page = await browser.newPage()
        await seed(page, ODS, { variant, mode: scheme })
        await page.goto(`${ODS}/tier1`, { waitUntil: 'networkidle' })
        await installHelpers(page)
      })
      test.afterAll(() => page.close())

      for (const component of TIER1) {
        test(component, async () => {
          const cases = CASES.filter((c) => c.component === component)
          const expected = SKINS[variant]
          const missing = cases.filter((c) => !expected[c.id]).map((c) => c.id)
          const rows = []
          for (const c of cases) {
            const { target, probes } = await drive(page, c)
            const values = await measure(target)
            const failures = expected[c.id] ? await verify(target, expected[c.id]) : null
            rows.push({ id: c.id, state: c.state, probes, values, expected: expected[c.id] ?? null, failures })
            evidence(`tier1/${variant}-${scheme}/${file(c.id)}.png`, await shotOf(page, c, target).screenshot())
          }
          await reset(page)
          const result = missing.length ? 'pending' : rows.every((r) => r.failures?.length === 0) ? 'pass' : 'fail'
          evidence(`tier1/${variant}-${scheme}/${component}.receipt.json`, JSON.stringify({ component, variant, scheme, result, missing, cases: rows }, null, 2))
          for (const r of rows) if (r.failures) expect(r.failures, `${variant}/${scheme} ${r.id}`).toEqual([])
          // Pending: the lane has not written every expectation yet. Never counted as evidence.
          test.skip(missing.length > 0, `pending ${variant}: ${missing.join(', ')}`)
        })
      }
    })
  }
}

// Theme-only: a variant without a skin renders exactly what the control build (no skin) renders.
for (const scheme of SCHEMES) {
  test.describe(`theme-only (win), ${scheme}`, () => {
    let ods: Page
    let control: Page
    test.beforeAll(async ({ browser }) => {
      ;[ods, control] = await Promise.all([browser.newPage(), browser.newPage()])
      for (const [page, origin] of [[ods, ODS], [control, CONTROL]] as const) {
        await seed(page, origin, { variant: 'win', mode: scheme })
        await page.goto(`${origin}/tier1`, { waitUntil: 'networkidle' })
      }
    })
    test.afterAll(async () => { await Promise.all([ods.close(), control.close()]) })

    for (const component of TIER1) {
      test(component, async () => {
        for (const c of CASES.filter((x) => x.component === component)) {
          const [a, b] = await Promise.all([drive(ods, c), drive(control, c)])
          const [got, want] = await Promise.all([measure(a.target), measure(b.target)])
          expect(got, `win/${scheme} ${c.id} equals the control build`).toEqual(want)
          evidence(`tier1/win-${scheme}/${file(c.id)}.png`, await shotOf(ods, c, a.target).screenshot())
        }
      })
    }
  })
}

test('default <-> shadcn <-> theme-only switch without reload', async ({ page, browser }) => {
  const control = await browser.newPage()
  await seed(control, CONTROL, { variant: 'win', mode: 'light' })
  await control.goto(`${CONTROL}/tier1`, { waitUntil: 'networkidle' })
  await seed(page, ODS, { variant: 'win', mode: 'light' })
  await page.goto('/tier1', { waitUntil: 'networkidle' })
  await installHelpers(page)
  const origin = await page.evaluate(() => performance.timeOrigin)
  const rest = CASES.filter((c) => c.state === 'rest' && !c.open)
  const checked: Record<string, number> = {}
  for (const variant of ['default', 'shadcn', 'win', 'default']) {
    await switchTo(page, variant, 'light')
    checked[variant] = 0
    for (const c of rest) {
      const { target } = await drive(page, c)
      if (variant === 'win') {
        const { target: ref } = await drive(control, c)
        expect(await measure(target), `win ${c.id}`).toEqual(await measure(ref))
        checked[variant]++
      } else if (SKINS[variant][c.id]) {
        expect(await verify(target, SKINS[variant][c.id]), `${variant} ${c.id}`).toEqual([])
        checked[variant]++
      }
    }
  }
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(origin)
  expect(checked.win).toBe(rest.length)
  evidence('tier1/switch.json', JSON.stringify({ checked, rest: rest.length }, null, 2))
  await control.close()
})
