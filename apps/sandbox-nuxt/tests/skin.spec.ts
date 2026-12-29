// N1 (decision 13): the shipped variable-first default skin on Button and Input, merged by mergeSkins.
import { realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { CONTROL, ODS } from '../playwright.config'
import { SKINS } from '../app/skins/merged'
import { collect, installHelpers, paintedShadow, seed, settle } from './support'

const box = (el: Element) => {
  const cs = getComputedStyle(el)
  return { h: parseFloat(cs.height), px: parseFloat(cs.paddingLeft), radius: parseFloat(cs.borderTopLeftRadius), bg: cs.backgroundColor, color: cs.color, shadow: cs.boxShadow, size: parseFloat(cs.fontSize), cls: el.className }
}

test('default variant: skinned sizes, fill and radius read ODS tokens; theme variants keep Nuxt UI values', async ({ page, browser }) => {
  await seed(page, ODS, { variant: 'default', mode: 'light' })
  const messages = collect(page)
  await page.goto('/skin', { waitUntil: 'networkidle' })
  await installHelpers(page)
  const tokens = await page.evaluate(() => {
    const { ods } = window as any
    return {
      sm: ods.length('var(--ods-button-size-sm)'), md: ods.length('var(--ods-button-size-md)'), lg: ods.length('var(--ods-button-size-lg)'),
      px: ods.length('var(--ods-button-padding-inline)'), pxDense: ods.length('var(--ods-button-dense-padding-inline)'), field: ods.length('var(--ods-field-size-md)'), radius: ods.length('var(--ods-radius-field)'),
      fill: ods.resolve('var(--ods-color-primary)'), hover: ods.resolve('var(--ods-color-primary-hover)'), text: ods.resolve('var(--ods-text-on-primary)'),
    }
  })
  for (const size of ['sm', 'md', 'lg'] as const) {
    const b = await page.$eval(`#skin-${size}`, box)
    expect(b.h, size).toBeCloseTo(tokens[size], 1)
    expect(b.px, size).toBeCloseTo(size === 'sm' ? tokens.pxDense : tokens.px, 1)
  }
  const md = await page.$eval('#skin-md', box)
  expect(md.bg).toBe(tokens.fill)
  expect(md.color).toBe(tokens.text)
  // Compound precedence: the skin's compound replaced Nuxt UI's primary/solid classes through twMerge.
  expect(md.cls).not.toMatch(/(^| )(bg-primary|text-inverted|hover:bg-primary\/75)( |$)/)
  expect(md.cls.indexOf('px-2.5')).toBe(-1)
  await page.hover('#skin-md')
  await settle(page)
  expect(await page.$eval('#skin-md', (el) => getComputedStyle(el).backgroundColor)).toBe(tokens.hover)
  const input = await page.$eval('#skin-input', box)
  expect(input.h).toBeCloseTo(tokens.field, 1)
  expect(input.radius).toBeCloseTo(tokens.radius, 1)
  expect(messages).toEqual([])

  // Theme-level variants render the merged classes with Nuxt UI's values (control has no skin).
  const control = await browser.newPage()
  await page.mouse.move(0, 0)
  // shadcn is skinned: the harness asserts it against tests/tier1/expect/shadcn.ts.
  for (const variant of ['win'] as const) {
    await seed(page, ODS, { variant, mode: 'dark' })
    await seed(control, CONTROL, { variant, mode: 'dark' })
    await Promise.all([page.goto('/skin', { waitUntil: 'networkidle' }), control.goto(`${CONTROL}/skin`, { waitUntil: 'networkidle' })])
    await Promise.all([settle(page), settle(control)])
    for (const id of ['skin-sm', 'skin-md', 'skin-lg', 'skin-input']) {
      const [a, b] = await Promise.all([page.$eval(`#${id}`, box), control.$eval(`#${id}`, box)])
      expect({ h: a.h, px: a.px, radius: a.radius, bg: a.bg, color: a.color, shadow: paintedShadow(a.shadow) }, `${variant} ${id}`)
        .toEqual({ h: b.h, px: b.px, radius: b.radius, bg: b.bg, color: b.color, shadow: paintedShadow(b.shadow) })
    }
  }
  await control.close()
})

for (const mode of ['light', 'dark'] as const) {
  test(`merged zen ${mode}: neutral key lifts, sinks and flattens when disabled`, async ({ page }) => {
    await seed(page, ODS, { variant: 'zen', mode })
    await page.goto('/skin', { waitUntil: 'networkidle' })
    const key = page.locator('#skin-neutral')
    const paint = async () => {
      await settle(page)
      return key.evaluate(box)
    }
    const rest = await paint()
    await key.hover()
    const hover = await paint()
    expect(hover.bg).not.toBe(rest.bg)
    expect(hover.shadow).not.toBe(rest.shadow)
    await page.mouse.down()
    const press = await paint()
    expect(press.bg).not.toBe(hover.bg)
    expect(press.shadow).toContain('inset')
    await page.mouse.up()
    await page.mouse.move(0, 0)
    // A real key: after a click, a modifier alone does not make Firefox show focus.
    await page.keyboard.press('Tab')
    await key.focus()
    await settle(page)
    expect(await key.evaluate((el) => getComputedStyle(el).outlineWidth)).toBe('2px')
    await key.evaluate((el) => el.setAttribute('disabled', ''))
    const disabled = await paint()
    expect(disabled.bg).not.toBe(rest.bg)
    await key.hover({ force: true })
    expect(await paint()).toEqual(disabled)
  })
}

// Nuxt UI gives these parts a shadow class of its own; each skin's variable must replace it (twMerge keeps
// both when it cannot tell a shadow from a shadow colour).
for (const { variant } of SKINS) {
  test(`${variant}: thumbs and popups paint the shadow their skin sets, not Nuxt UI's`, async ({ page }) => {
    await seed(page, ODS, { variant, mode: 'light' })
    await page.goto('/tier1', { waitUntil: 'networkidle' })
    const check = async (selector: string, name: string) => {
      const part = page.locator(selector).first()
      await expect(part).toBeVisible()
      await settle(page)
      const { got, want } = await part.evaluate((el, name) => {
        const probe = document.createElement('i')
        const set = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
        probe.style.boxShadow = set
        document.body.append(probe)
        const want = set && getComputedStyle(probe).boxShadow
        probe.remove()
        return { got: getComputedStyle(el).boxShadow, want }
      }, name)
      expect(await part.getAttribute('class'), `${name}: Nuxt UI's shadow class is replaced`).not.toMatch(/(^| )shadow-(xs|sm|md|lg)( |$)/)
      if (!want) return
      if (paintedShadow(want) === 'none') expect(paintedShadow(got), `${name}: flat`).toBe('none')
      else expect(paintedShadow(got).endsWith(paintedShadow(want)), `${name}: ${got} ends with ${want}`).toBe(true)
    }
    await check('#t1-switch [data-slot=thumb]', '--_ods-nx-switch-thumb-shadow')
    await check('#t1-tabs [data-slot=indicator]', '--_ods-nx-tabs-thumb-shadow')
    await page.locator('#t1-menu-trigger').click()
    await check('[role=menu]', '--_ods-nx-menu-shadow')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toBeHidden()
    await page.locator('#t1-dialog-trigger').click()
    await check('[role=dialog]', '--_ods-nx-dialog-shadow')
  })
}

test('zen: the keyboard frame of list items is rounded and inside the item, in every kind of list', async ({ page }) => {
  await seed(page, ODS, { variant: 'zen', mode: 'dark' })
  await page.goto('/focus', { waitUntil: 'networkidle' })
  const framed = async (name: string, list: string) => {
    const item = page.locator(`${list} [data-slot=item][data-highlighted]:visible`)
    await expect(item, name).toBeVisible()
    await settle(page)
    const css = await item.evaluate((el) => { const c = getComputedStyle(el); return { line: c.outlineStyle, inside: parseFloat(c.outlineOffset) < 0, round: parseFloat(c.borderTopLeftRadius) > 8 } })
    expect(css, name).toEqual({ line: 'solid', inside: true, round: true })
  }
  for (const [name, selector] of [['command palette', '#focus-palette'], ['listbox with a filter', '#focus-filter']]) {
    await page.locator(`${selector} input`).focus()
    await page.keyboard.press('ArrowDown')
    await framed(name, selector)
  }
  for (const id of ['focus-select-menu', 'focus-select-plain']) {
    await page.locator(`#${id}`).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('listbox').last()).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await framed(id, '[data-side][data-state=open]') // the list before it may still be closing
    await page.keyboard.press('Escape')
    await expect(page.locator(`#${id}`)).toHaveAttribute('aria-expanded', 'false')
  }
})

test('consumer overrides: unprefixed classes and the ui prop replace skin classes; token overrides reach them', async ({ page }) => {
  await seed(page, ODS, { variant: 'default', mode: 'light' })
  await page.goto('/skin', { waitUntil: 'networkidle' })
  await settle(page)
  const byClass = await page.$eval('#override-class', box)
  expect([byClass.h, byClass.px, byClass.bg]).toEqual([24, 4, 'rgb(18, 52, 86)'])
  expect(byClass.cls).not.toContain('h-[var(--_ods-nx-button-h-md')
  expect((await page.$eval('#override-ui', box)).h).toBe(28)
  const input = await page.$eval('#override-input', box)
  expect([input.h, input.radius]).toEqual([48, 0])
  // A token override reaches the skinned parts: the skins read --ods-* only through their variables.
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--ods-button-size-md', '3.5rem')
    document.documentElement.style.setProperty('--ods-color-primary', 'rgb(1, 2, 3)')
  })
  await settle(page) // Button transitions its colours
  const md = await page.$eval('#skin-md', box)
  expect([md.h, md.bg]).toEqual([56, 'rgb(1, 2, 3)'])
})

test('the twMerge config keeps text-ods-* sizes next to colours; without it the size is lost', async ({ page }) => {
  await seed(page, ODS, { variant: 'default', mode: 'light' })
  await page.goto('/skin', { waitUntil: 'networkidle' })
  await installHelpers(page)
  await settle(page)
  const caption = await page.evaluate(() => (window as any).ods.length('var(--ods-font-size-caption)'))
  const size = await page.$eval('#merge-size', box)
  expect(size.cls).toContain('text-ods-caption')
  expect(size.cls).not.toMatch(/(^| )text-sm( |$)/)
  expect(size.size).toBeCloseTo(caption, 1)
  const both = await page.$eval('#merge-colour', box)
  expect(both.cls).toContain('text-ods-caption')
  expect(both.cls).toContain('text-ods-text-strong')
  expect(both.size).toBeCloseTo(caption, 1)
  // Same merges through tailwind-merge as Nuxt UI resolves it, with and without the ODS config.
  const nuxtUi = join(realpathSync('node_modules/@nuxt/ui'), 'package.json')
  const { twMerge, extendTailwindMerge } = await import(createRequire(nuxtUi).resolve('tailwind-merge'))
  const { odsTwMergeConfig } = await import('@osmova/design-system/nuxt-ui')
  const classes = 'px-2.5 text-sm text-inverted text-ods-caption'
  expect(extendTailwindMerge(odsTwMergeConfig)(classes)).toBe('px-2.5 text-inverted text-ods-caption')
  expect(twMerge(classes)).toBe('px-2.5 text-sm text-ods-caption')
})
