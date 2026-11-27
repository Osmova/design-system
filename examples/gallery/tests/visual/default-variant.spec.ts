import { expect, test } from '@playwright/test'
import { computed, customProperty, waitForThemePaint } from './helpers'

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

  const readonly = control('readonly')
  expect(await computed(page, readonly, 'border-color', '::before')).toBe('rgb(232, 232, 236)')
  await page.locator(`${readonly} input`).focus()
  await waitForThemePaint(page)
  expect(await computed(page, readonly, 'border-color', '::before')).toBe('rgb(0, 100, 255)')
  expect(await computed(page, readonly, 'border-width', '::before')).toBe('2px')
  expect(await computed(page, readonly, 'box-shadow')).toBe('none')
})

test('Osmova fields rest on a fill distinct from page and card', async ({ page }) => {
  for (const [mode, fill, disabled] of [['light', 'rgb(236, 238, 241)', '#9ca3af'], ['dark', 'rgb(34, 39, 51)', '#5b6475']]) {
    await page.goto(`/#forms?variant=default&mode=${mode}`)
    await expect(page.locator('body')).toHaveAttribute('data-qds-resolved', mode)
    await waitForThemePaint(page)
    expect(await computed(page, '[data-test="qds-forms-state-rest"] .q-field__control', 'background-color')).toBe(fill)
    expect(await computed(page, '[data-test="qds-forms-state-rest"] .q-field__control', 'border-color', '::before')).not.toBe(fill)
    expect(await customProperty(page, '--qds-fg-disabled')).toBe(disabled)
  }
})

test('Osmova light draws positive and warning graphics with the 3:1 foreground', async ({ page }) => {
  for (const [mode, positive, warning] of [['light', 'rgb(1, 121, 83)', 'rgb(124, 97, 27)'], ['dark', 'rgb(68, 223, 163)', 'rgb(255, 202, 67)']]) {
    await page.goto(`/#catalog?variant=default&mode=${mode}`)
    await expect(page.locator('body')).toHaveAttribute('data-qds-resolved', mode)
    for (const [role, color] of [['positive', positive], ['warning', warning]]) {
      await page.evaluate((next) => {
        for (const inner of document.querySelectorAll('[data-test="qds-catalog-checkbox"] .q-checkbox__inner, [data-test="qds-catalog-toggle"] .q-toggle__inner')) {
          inner.className = inner.className.replace(/\btext-\w+/, `text-${next}`)
        }
      }, role)
      await waitForThemePaint(page)
      expect(await computed(page, '[data-test="qds-catalog-checkbox"] .q-checkbox__bg', 'background-color')).toBe(color)
      expect(await computed(page, '[data-test="qds-catalog-toggle"] .q-toggle__track', 'background-color')).toBe(color)
    }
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

test('Osmova local-dark cards repaint when the variant sits below the theme root', async ({ page }) => {
  await page.goto('/#catalog?variant=win&mode=light')
  await expect(page.locator('body')).toHaveAttribute('data-qds-variant', 'win')
  const card = await page.evaluate(() => {
    const host = document.createElement('div')
    host.className = 'qds-variant-default'
    host.innerHTML = '<div class="q-card q-card--dark" data-test="qds-nested-osmova-dark"></div>'
    document.body.append(host)
    const style = getComputedStyle(host.firstElementChild as Element)
    return { bg: style.getPropertyValue('--qds-bg-card').trim(), scheme: style.colorScheme }
  })
  expect(card).toEqual({ bg: '#151821', scheme: 'dark' })
})
