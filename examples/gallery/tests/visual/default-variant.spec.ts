import { expect, test, type Locator } from '@playwright/test'
import { applyTheme, computed, customProperty, resolvedColor, waitForThemePaint } from './helpers'

function paintedContrast(locator: Locator, compare: 'text' | 'placeholder' | 'fill') {
  return locator.evaluate((element, compare) => {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
    const paint = (color: string) => { context.fillStyle = color; context.fillRect(0, 0, 1, 1) }
    const luminance = () => Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3), channel => {
      const value = channel / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0.05)
    const fills: string[] = []
    for (let node: Element | null = compare === 'fill' ? element.parentElement : element; node; node = node.parentElement) {
      fills.unshift(getComputedStyle(node).backgroundColor)
    }
    paint('white')
    fills.forEach(paint)
    const backdrop = luminance()
    const color = compare === 'fill' ? getComputedStyle(element).backgroundColor
      : getComputedStyle(element, compare === 'placeholder' ? '::placeholder' : null).color
    paint(color)
    const foreground = luminance()
    return Math.max(foreground, backdrop) / Math.min(foreground, backdrop)
  }, compare)
}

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
  const control = '[data-test="qds-forms-state-rest"] .q-field__control'
  for (const [mode, disabled] of [['light', '#9ca3af'], ['dark', '#5b6475']] as const) {
    await page.goto(`/#forms?variant=default&mode=${mode}`)
    await expect(page.locator('body')).toHaveAttribute('data-qds-resolved', mode)
    await waitForThemePaint(page)
    const fill = await computed(page, control, 'background-color')
    if (mode === 'light') expect(await paintedContrast(page.locator(control), 'fill')).toBeGreaterThanOrEqual(1.24)
    else expect(fill).toBe('rgb(34, 39, 51)')
    expect(await paintedContrast(page.locator(`${control} input`), 'placeholder')).toBeGreaterThanOrEqual(4.5)
    expect(await computed(page, control, 'border-color', '::before')).not.toBe(fill)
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

for (const mode of ['light', 'dark'] as const) {
  test(`Default ${mode} pairs picker labels and icons with the active fill`, async ({ page }) => {
    await page.goto(`/#catalog?variant=default&mode=${mode}`)
    await applyTheme(page, mode, 'default')
    const color = page.locator('[data-test="qds-catalog-color-spectrum"]')
    const header = color.locator('.q-color-picker__header-tabs .q-tab--active')
    const icon = color.locator('.q-color-picker__footer .q-tab--active .q-icon')
    const time = page.locator('[data-test="qds-catalog-time"] .q-time__header-ampm')
    const activeTime = time.locator('.q-time__link--active')
    await expect(color.locator('.q-tab').first()).toHaveCSS('transition-property', 'none')
    await expect(activeTime).toHaveCSS('transition-property', 'none')
    for (const label of [header.locator('.q-tab__label'), icon, activeTime]) {
      expect(await paintedContrast(label, 'text')).toBeGreaterThanOrEqual(4.5)
    }
    await color.getByRole('tab', { name: 'HEXA', exact: true }).click()
    await expect(header).toHaveText('HEXA')
    await waitForThemePaint(page)
    expect(await paintedContrast(header.locator('.q-tab__label'), 'text')).toBeGreaterThanOrEqual(4.5)
    await time.getByText('PM', { exact: true }).click()
    await expect(activeTime).toHaveText('PM')
    await waitForThemePaint(page)
    expect(await paintedContrast(activeTime, 'text')).toBeGreaterThanOrEqual(4.5)

    await page.emulateMedia({ forcedColors: 'active' })
    const pair = await page.evaluate(() => {
      const probe = document.createElement('span')
      probe.style.cssText = 'forced-color-adjust: none; color: HighlightText; background-color: Highlight'
      document.body.append(probe)
      const { color, backgroundColor } = getComputedStyle(probe)
      probe.remove()
      return { color, backgroundColor }
    })
    for (const thumb of [header, color.locator('.q-color-picker__footer .q-tab--active'), activeTime]) {
      await expect(thumb).toHaveCSS('color', pair.color)
      await expect(thumb).toHaveCSS('background-color', pair.backgroundColor)
    }
    await expect(icon).toHaveCSS('color', pair.color)
  })

  test(`Default ${mode} adds a soft edge to nested cards and neutral tiles`, async ({ page }) => {
    await page.goto(`/#components?variant=default&mode=${mode}`)
    await applyTheme(page, mode, 'default')
    const edge = await resolvedColor(page, '--qds-card-border')
    const card = page.locator('[data-test="qds-card-header-action"]')
    await expect(card).toHaveCSS('outline-style', 'solid')
    await expect(card).toHaveCSS('outline-color', edge)
    await expect(card).toHaveCSS('outline-offset', '-1px')

    await page.goto(`/#apps?variant=default&mode=${mode}`)
    const tiles = page.locator('[data-test="qds-apps-tiles"]')
    const neutral = tiles.locator('.qds-tile:not([class*="qds-tile--"])').first()
    await expect(neutral).toHaveCSS('outline-style', 'solid')
    await expect(neutral).toHaveCSS('outline-color', edge)
    await expect(tiles.locator('.qds-tile[class*="qds-tile--"]').first()).not.toHaveCSS('outline-color', edge)
  })
}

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
