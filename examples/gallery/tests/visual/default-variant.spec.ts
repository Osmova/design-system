import { expect, test } from '@playwright/test'
import { CANONICAL_VARIANTS, applyTheme, computed, resolvedColor, resolvedShadow, waitForThemePaint, type Variant } from './helpers'
import { byHook, paint } from './shadcn-browser'

test('Osmova fields use one border for rest, focus and validation', async ({ page }) => {
  await page.goto('/#forms?variant=default&mode=light')
  await expect(page.locator('body')).toHaveAttribute('data-qds-variant', 'default')
  const control = (state: string) => `[data-test="qds-forms-state-${state}"] .q-field__control`
  const rest = control('rest')
  expect(await computed(page, rest, 'border-radius')).toBe('8px')
  expect(await computed(page, rest, 'height')).toBe('48px')
  for (const [size, height] of [['dense', '40px'], ['default', '48px'], ['lg', '56px']]) {
    expect(await computed(page, `[data-test="qds-forms-variant-outlined-${size}"] .q-field__control`, 'height')).toBe(height)
  }
  expect(await computed(page, rest, 'border-color', '::before')).toBe('rgb(232, 232, 236)')
  for (const [variant, width] of [['outlined', '2px'], ['filled', '0px'], ['standout', '1px']]) {
    const field = `${byHook(`qds-forms-variant-${variant}-default`)} .q-field__control`
    expect(await computed(page, field, 'box-shadow')).toBe('none')
    expect(await computed(page, field, 'border-width', '::before')).toBe(width)
  }

  for (const [state, color] of [
    ['rest', 'rgb(0, 100, 255)'],
    ['positive', 'rgb(1, 121, 83)'],
    ['warning', 'rgb(124, 97, 27)'],
    ['error', 'rgb(180, 29, 62)'],
  ]) {
    const field = control(state)
    await page.locator(`${field} input`).focus()
    await waitForThemePaint(page)
    expect(await computed(page, field, 'border-color', '::before')).toBe(color)
    expect(await computed(page, field, 'border-width', '::before')).toBe('2px')
    expect(await computed(page, field, 'display', '::after')).toBe('none')
    expect(await computed(page, field, 'box-shadow')).toContain('0px 0px 0px 4px')
  }
})

test('Osmova segments and filter chips share the pill selection treatment', async ({ page }) => {
  await page.goto('/#components?variant=default&mode=light')
  const group = '[data-test="qds-toggle-color"]'
  expect(await computed(page, `${group} [aria-pressed="false"]`, 'background-color')).toBe('rgba(0, 0, 0, 0)')
  expect(await computed(page, `${group} [aria-pressed="false"]`, 'border-color')).toBe('rgb(209, 213, 219)')
  expect(await computed(page, `${group} [aria-pressed="true"]`, 'background-color')).toBe('rgb(31, 41, 55)')
  expect(await computed(page, `${group} [aria-pressed="true"]`, 'color')).toBe('rgb(255, 255, 255)')

  await page.goto('/#forms?variant=default&mode=light')
  const chips = '[data-test="qds-forms-pills"] .q-chip'
  const home = page.locator('[data-test="qds-forms-pills"]').getByRole('button', { name: 'Home', exact: true })
  await home.click()
  await expect(home).toHaveAttribute('aria-pressed', 'true')
  await waitForThemePaint(page)
  expect(await computed(page, `${chips}[aria-pressed="true"]`, 'background-color')).toBe('rgb(31, 41, 55)')
  expect(await computed(page, `${chips}[aria-pressed="true"]`, 'color')).toBe('rgb(255, 255, 255)')
})

for (const mode of ['light', 'dark']) {
  const open = (section: string) => `/#${section}?variant=default&mode=${mode}`

  test(`Osmova selected tabs and picker labels are readable in ${mode}`, async ({ page }) => {
    await page.goto(open('components'))
    for (const kind of ['horizontal', 'vertical', 'ink', 'line']) {
      const active = `${byHook(`qds-tabs-${kind}`)} .q-tab--active`
      for (const part of ['.q-tab__label', '.q-tab__icon']) {
        expect((await paint(page.locator(`${active} ${part}`))).textContrast, `${kind} ${part}`).toBeGreaterThanOrEqual(4.5)
      }
    }
    for (const kind of ['horizontal', 'ink', 'line']) {
      const indicator = `${byHook(`qds-tabs-${kind}`)} .q-tab--active .q-tab__indicator`
      expect(await computed(page, indicator, 'display')).toBe(kind === 'line' ? 'block' : 'none')
    }
    await page.goto(open('catalog'))
    for (const selector of [
      `${byHook('qds-catalog-color')} .q-tab--active .q-tab__icon`,
      `${byHook('qds-catalog-time')} .q-time__header-ampm .q-time__link--active`,
    ]) {
      expect((await paint(page.locator(selector).first())).textContrast, selector).toBeGreaterThanOrEqual(4.5)
    }
  })

  test(`Explicit card and tab styles work across variants in ${mode}`, async ({ page }) => {
    for (const variant of CANONICAL_VARIANTS) {
      await page.goto(`/?specimen=${variant}#components?variant=${variant}&mode=${mode}`)
      await expect(page.locator('body')).toHaveAttribute('data-qds-variant', variant)
      const card = page.locator(byHook('qds-card-borderless'))
      await expect(card).toHaveCSS('border-top-width', '0px')
      await expect(card).toHaveCSS('box-shadow', 'none')
      const ink = page.locator(`${byHook('qds-tabs-ink')} .q-tab--active`)
      const line = page.locator(`${byHook('qds-tabs-line')} .q-tab--active`)
      await expect(ink).toHaveCSS('background-color', await resolvedColor(page, '--qds-fg-strong'))
      expect((await paint(ink.locator('.q-tab__label'))).textContrast, variant).toBeGreaterThanOrEqual(4.5)
      await expect(line).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      await expect(line.locator('.q-tab__indicator')).toHaveCSS('display', 'block')
    }
  })

  test(`Osmova card, heading, overline and dialog tokens are measured in ${mode}`, async ({ page }) => {
    await page.goto(open('components'))
    const card = page.locator(byHook('qds-card-default'))
    await expect(card).toHaveCSS('background-color', await resolvedColor(page, '--qds-surface-0'))
    await expect(card).toHaveCSS('border-top-width', '1px')
    await expect(card).toHaveCSS('box-shadow', 'none')
    const borderless = page.locator(byHook('qds-card-borderless'))
    await expect(borderless).toHaveCSS('background-color', await resolvedColor(page, '--qds-bg-surface-1'))
    await expect(borderless).toHaveCSS('border-top-width', '0px')
    await expect(borderless).toHaveCSS('box-shadow', 'none')

    await page.locator(byHook('qds-dialog-persistent-trigger')).click()
    const dialog = page.locator(byHook('qds-dialog-persistent'))
    await expect(dialog).toBeVisible()
    await waitForThemePaint(page)
    await expect(dialog).toHaveCSS('border-radius', '16px')
    expect(await computed(page, byHook('qds-dialog-persistent'), 'box-shadow')).toContain(await resolvedShadow(page, '--qds-shadow-lg'))
    await page.keyboard.press('Escape')

    await page.goto(open('typography'))
    const strong = await resolvedColor(page, '--qds-fg-strong')
    for (const level of ['h2', 'h3', 'h6']) await expect(page.locator(`.text-${level}`).last()).toHaveCSS('color', strong)
    await expect(page.locator(byHook('qds-type-overline-capitalize'))).toHaveCSS('color', await resolvedColor(page, '--qds-fg-brand'))
  })

  test(`Osmova drawer paints from its own surface, text and edge tokens in ${mode}`, async ({ page }) => {
    await page.goto('/conformance.html')
    await applyTheme(page, mode as 'light' | 'dark', 'default')
    const drawer = page.locator('[data-native="layout"] .q-drawer')
    await expect(drawer).toHaveCSS('background-color', await resolvedColor(page, '--qds-surface-1'))
    await expect(drawer).toHaveCSS('color', await resolvedColor(page, '--qds-text'))
    expect(await resolvedColor(page, '--qds-sidebar-border')).toBe(await resolvedColor(page, '--qds-border'))
  })

  test(`Osmova popup proxy has one readable surface in ${mode}`, async ({ page }) => {
    await page.goto(open('components'))
    const trigger = page.locator(byHook('qds-popup-proxy-trigger'))
    const mobile = (page.viewportSize()?.width ?? 0) < 450
    const content = page.locator(byHook('qds-popup-proxy-card'))
    await trigger.click()
    const surface = mobile ? content : page.locator('.q-menu').filter({ has: content })
    await expect(surface).toBeVisible()
    await waitForThemePaint(page)
    const background = await surface.evaluate(element => getComputedStyle(element).backgroundColor)
    expect(background).toBe(await resolvedColor(page, mobile ? '--qds-bg-card' : '--qds-bg-flyout'))
    expect((await paint(content.locator('.qds-text-muted'))).textContrast).toBeGreaterThanOrEqual(4.5)
    if (!mobile) await expect(content).toHaveCSS('box-shadow', 'none')
    await page.keyboard.press('Escape')
    await expect(content).toBeHidden()
  })

  test(`Osmova touch targets preserve static chips and calendar layout in ${mode}`, async ({ page, hasTouch }) => {
    test.skip(!hasTouch, 'coarse pointer only')
    await page.goto(open('components'))
    const chip = page.getByRole('button', { name: 'Remove Removable chip' })
    const box = (await chip.boundingBox())!
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24)
    expect((await page.locator(byHook('qds-chip-tonal')).boundingBox())!.height).toBe(28)
    expect((await page.locator(`${byHook('qds-tabs-scroll')} .q-tab--active`).boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await chip.tap({ position: { x: 1, y: box.height / 2 } })
    await expect(chip).toBeHidden()

    await page.goto(open('catalog'))
    const cell = page.locator(`${byHook('qds-catalog-date')} .q-date__calendar-item:has(> button:not(.disabled))`).first()
    const day = cell.locator('button')
    const [dayBox, cellBox] = await Promise.all([day.boundingBox(), cell.boundingBox()])
    expect(dayBox!.width).toBeCloseTo(cellBox!.width)
    expect(dayBox!.height).toBeCloseTo(cellBox!.height)
    expect(dayBox!.height).toBeGreaterThanOrEqual(40)
  })

  test(`Osmova tooltip opens by focus and dismisses in ${mode}`, async ({ page }) => {
    await page.goto(open('components'))
    const target = page.locator(byHook('qds-tooltip-hover-target'))
    const tooltip = page.locator(byHook('qds-tooltip-hover'))
    if (await page.evaluate(() => matchMedia('(hover: hover)').matches)) {
      await target.hover()
      await expect(tooltip).toBeVisible()
      await page.mouse.move(0, 0)
      await expect(tooltip).toBeHidden()
    }
    await page.keyboard.press('Tab')
    await target.focus()
    await expect(tooltip).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(tooltip).toBeHidden()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(tooltip).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(tooltip).toBeHidden()
  })
}

const darkBarEdge: Partial<Record<Variant, string>> = { win: '--qds-stroke-subtle', one: '--qds-stroke-subtle', term: '--qds-stroke-subtle', default: '--qds-stroke-subtle', shadcn: '--qds-stroke-divider', zen: '--qds-stroke-default' }

for (const variant of CANONICAL_VARIANTS) {
  test(`Dark header and footer edges keep their ${variant} ownership`, async ({ page }) => {
    await page.goto('/conformance.html')
    await applyTheme(page, 'dark', variant)
    const edges = [
      await computed(page, '[data-native="layout"] .q-header', 'border-bottom-color'),
      await computed(page, '[data-native="layout"] .q-footer', 'border-top-color'),
    ]
    const token = darkBarEdge[variant]
    for (const edge of edges) {
      expect(edge).not.toBe('rgba(255, 255, 255, 0.28)')
      if (token) expect(edge).toBe(await resolvedColor(page, token))
      if (variant === 'glass') expect(edge).toBe('rgba(0, 0, 0, 0)')
    }
  })
}
