import { expect, test, type Locator, type Page } from '@playwright/test'
import { CANONICAL_VARIANTS, applyTheme, computed, customProperty, resolvedColor, resolvedShadow, waitForThemePaint, type Variant } from './helpers'
import { byHook, paint } from './shadcn-browser'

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

function colorContrast(page: Page, a: string, b: string) {
  return page.evaluate(([a, b]) => {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
    const luminance = (color: string) => {
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3), channel => {
        const value = channel / 255
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
      }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0.05)
    }
    const [x, y] = [luminance(a), luminance(b)]
    return Math.max(x, y) / Math.min(x, y)
  }, [a, b])
}

test('Osmova fields use one border for rest, focus and validation', async ({ page }) => {
  await page.goto('/#forms?variant=default&mode=light')
  await expect(page.locator('body')).toHaveAttribute('data-qds-variant', 'default')
  const control = (state: string) => `[data-test="qds-forms-state-${state}"] .q-field__control`
  const rest = control('rest')
  expect(await computed(page, rest, 'border-radius')).toBe('8px')
  expect(await computed(page, rest, 'height')).toBe('46px')
  for (const [size, height] of [['dense', '36px'], ['default', '46px'], ['lg', '54px']]) {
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
    // No focus bar: framed fields keep the shared ::after bar collapsed at scaleX(0).
    expect(await computed(page, field, 'transform', '::after')).toBe('matrix(0, 0, 0, 1, 0, 0)')
    expect(await computed(page, field, 'clip-path', '::after')).toBe('inset(calc(100% - 2px) 0px 0px)')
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

test('Osmova outlined fields rest white with the site grey edge in light and on a distinct fill in dark', async ({ page }) => {
  const control = '[data-test="qds-forms-state-rest"] .q-field__control'
  for (const [mode, disabled] of [['light', '#9ca3af'], ['dark', '#5b6475']] as const) {
    await page.goto(`/#forms?variant=default&mode=${mode}`)
    await expect(page.locator('body')).toHaveAttribute('data-qds-resolved', mode)
    await waitForThemePaint(page)
    const fill = await computed(page, control, 'background-color')
    expect(fill).toBe(mode === 'light' ? 'rgb(255, 255, 255)' : 'rgb(34, 39, 51)')
    expect(await paintedContrast(page.locator(`${control} input`), 'placeholder')).toBeGreaterThanOrEqual(4.5)
    const edge = await computed(page, control, 'border-color', '::before')
    if (mode === 'light') expect(edge).toBe('rgb(232, 232, 236)')
    else expect(edge).not.toBe(fill)
    expect(await computed(page, control, 'border-width', '::before')).toBe('2px')
    expect(await customProperty(page, '--qds-fg-disabled')).toBe(disabled)
  }
})

test('Osmova light tells outlined, filled and standout apart at rest', async ({ page }) => {
  await page.goto('/#forms?variant=default&mode=light')
  await expect(page.locator('body')).toHaveAttribute('data-qds-resolved', 'light')
  await waitForThemePaint(page)
  const paint = async (variant: string) => {
    const control = `${byHook(`qds-forms-variant-${variant}-default`)} .q-field__control`
    return { fill: await computed(page, control, 'background-color'), edge: await computed(page, control, 'border-color', '::before') }
  }
  const [outlined, filled, standout] = await Promise.all(['outlined', 'filled', 'standout'].map(paint))
  expect(new Set([outlined.fill, filled.fill, standout.fill]).size).toBe(3)
  expect(outlined.fill).toBe('rgb(255, 255, 255)')
  expect(filled.fill).toBe('rgb(209, 213, 219)')
  expect(standout.fill).toBe(await resolvedColor(page, '--qds-surface-2'))
  expect(standout.edge, 'standout keeps a visible rest edge').not.toBe(standout.fill)
})

// 0.11's #dee0e4 fill measured 1.32:1 against white: the 0.12 site grey must stay at least as visible.
test('Osmova light filled fields keep a 1.32:1 boundary against white and the card, with AA text', async ({ page }) => {
  await page.goto('/#forms?variant=default&mode=light')
  await expect(page.locator('body')).toHaveAttribute('data-qds-resolved', 'light')
  await waitForThemePaint(page)
  const control = page.locator(`${byHook('qds-forms-variant-filled-default')} .q-field__control`)
  const ratio = (a: string, b: string) => colorContrast(page, a, b)
  const fill = await control.evaluate(element => getComputedStyle(element).backgroundColor)
  const galleryCard = await page.locator('[data-test="qds-forms-variants"]').evaluate(element => getComputedStyle(element).backgroundColor)
  // Top-level Osmova cards paint the canvas; --qds-bg-card is the nested-card and panel surface.
  expect(galleryCard).toBe(await resolvedColor(page, '--qds-bg-canvas'))
  expect(galleryCard).toBe('rgb(255, 255, 255)')
  expect(await resolvedColor(page, '--qds-bg-card')).toBe('rgb(247, 247, 248)')
  expect(await ratio(fill, 'rgb(255, 255, 255)'), 'filled fill against white').toBeGreaterThanOrEqual(1.32)
  expect(await ratio(fill, galleryCard), 'filled fill against the gallery card').toBeGreaterThanOrEqual(1.32)
  expect(await ratio(fill, await resolvedColor(page, '--qds-bg-card')), 'filled fill against the card token surface').toBeGreaterThanOrEqual(1.32)
  expect(await paintedContrast(control, 'fill'), 'filled fill against its painted backdrop').toBeGreaterThanOrEqual(1.32)
  expect(await paintedContrast(control.locator('input'), 'placeholder'), 'filled placeholder').toBeGreaterThanOrEqual(4.5)
  expect(await paintedContrast(control.locator('.q-field__label'), 'text'), 'filled label').toBeGreaterThanOrEqual(4.5)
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

test('Osmova accent selection controls paint the 3:1 gold with a readable mark in light and dark', async ({ page }) => {
  for (const [mode, gold] of [['light', 'rgb(135, 107, 36)'], ['dark', 'rgb(255, 202, 67)']]) {
    await page.goto(`/#catalog?variant=default&mode=${mode}`)
    await expect(page.locator('body')).toHaveAttribute('data-qds-resolved', mode)
    await page.evaluate(() => {
      for (const control of document.querySelectorAll('[data-test="qds-catalog-checkbox"], [data-test="qds-catalog-radio"], [data-test="qds-catalog-toggle"]')) {
        for (const node of [control, ...control.querySelectorAll('[class*="text-"]')]) node.className = node.className.replace(/\btext-(primary|accent)\b/, 'text-accent')
      }
    })
    await waitForThemePaint(page)
    const checkbox = page.locator('[data-test="qds-catalog-checkbox"] .q-checkbox__bg')
    const track = page.locator('[data-test="qds-catalog-toggle"] .q-toggle__track')
    const radio = page.locator('[data-test="qds-catalog-radio"] .q-radio__inner')
    expect(await computed(page, '[data-test="qds-catalog-checkbox"] .q-checkbox__inner', 'color')).toBe(gold)
    expect(await checkbox.evaluate(element => getComputedStyle(element).backgroundColor)).toBe(gold)
    expect(await track.evaluate(element => getComputedStyle(element).backgroundColor)).toBe(gold)
    expect(await radio.evaluate(element => getComputedStyle(element).color)).toBe(gold)
    for (const [name, control] of [['checkbox', checkbox], ['toggle track', track]] as const) {
      expect(await paintedContrast(control, 'fill'), `${mode} accent ${name} against its backdrop`).toBeGreaterThanOrEqual(3)
    }
    expect(await paintedContrast(radio, 'text'), `${mode} accent radio against its backdrop`).toBeGreaterThanOrEqual(3)
    const mark = await computed(page, '[data-test="qds-catalog-checkbox"] .q-checkbox__svg', 'color')
    expect(await colorContrast(page, mark, gold), `${mode} accent checkbox mark on the fill`).toBeGreaterThanOrEqual(4.5)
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

for (const mode of ['light', 'dark'] as const) {
  test(`Default ${mode} pairs picker labels and icons with the active fill`, async ({ page }) => {
    await page.goto(`/#catalog?variant=default&mode=${mode}`)
    await applyTheme(page, mode, 'default')
    const color = page.locator('[data-test="qds-catalog-color-spectrum"]')
    const header = color.locator('.q-color-picker__header-tabs .q-tab--active')
    const icon = color.locator('.q-color-picker__footer .q-tab--active .q-icon')
    const time = page.locator('[data-test="qds-catalog-time"] .q-time__header-ampm')
    const activeTime = time.locator('.q-time__link--active')
    await waitForThemePaint(page)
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
