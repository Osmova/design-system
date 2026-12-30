import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { installHelpers, seed, settle } from './support'

const variants = ['zen', 'ink'] as const
const schemes = ['light', 'dark'] as const
const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const states = ['unchecked', 'checked', 'mixed', 'invalid', 'disabled'] as const

test.use({ deviceScaleFactor: 3 })

async function open(page: Page, variant: typeof variants[number], scheme: typeof schemes[number]) {
  await seed(page, { variant, mode: scheme }, scheme)
  await page.goto('/checkboxes')
  await expect(page.locator('html')).toHaveAttribute('data-ods-variant', variant)
  await expect(page.locator('html')).toHaveAttribute('data-ods-scheme', scheme)
  await expect(page.locator('#checkbox-board')).toHaveAttribute('data-ready', 'true')
}

async function paint(page: Page, variant: typeof variants[number]) {
  await installHelpers(page)
  const board = page.locator('#checkbox-board')
  const png = (await board.screenshot({ animations: 'disabled' })).toString('base64')
  return board.evaluate(async (board, { png, variant, sizes, states }) => {
    const { contrast, rgba, resolve } = (window as any).ods
    const image = new Image()
    image.src = `data:image/png;base64,${png}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(image, 0, 0)
    const { data } = ctx.getImageData(0, 0, image.width, image.height)
    const origin = board.getBoundingClientRect()
    const scale = image.width / origin.width
    const pageColor = getComputedStyle(document.body).backgroundColor
    const rgb = (c: number[]) => `rgb(${c.slice(0, 3).join(', ')})`
    const read = (el: Element, native: boolean, state: typeof states[number]) => {
      const box = getComputedStyle(el)
      const selected = ['checked', 'mixed', 'disabled'].includes(state)
      const indicator = selected ? (native ? el : el.querySelector('[data-slot=indicator]')) : null
      const drawn = variant === 'ink'
      const fill = getComputedStyle(indicator ?? el).backgroundColor
      const ground = rgba(fill)[3] === 255 ? fill : pageColor
      const edge = drawn ? getComputedStyle(el, '::before').backgroundColor
        : resolve(box.getPropertyValue(selected ? '--_ods-nx-check-selected-edge' : '--_ods-nx-check-stroke'))
      const mark = indicator && (native || drawn ? getComputedStyle(indicator, '::after')
        : getComputedStyle(indicator.querySelector('[data-slot=icon]')!))
      const markColor = mark?.backgroundColor
      const { x, y, width, height } = el.getBoundingClientRect()
      const left = Math.round((x - origin.x) * scale), top = Math.round((y - origin.y) * scale)
      const w = Math.round(width * scale), h = Math.round(height * scale)
      const pixel = (col: number, row: number) => {
        const start = ((top + row) * image.width + left + col) * 4
        return [...data.slice(start, start + 3)]
      }
      // A horizontal band through the top edge, away from the rounded corners and the ink tick's tip.
      let edgePixels = 0
      for (let col = Math.ceil(w * 0.3); col < w * 0.65; col++) {
        if ([...Array(Math.ceil(2 * scale)).keys()].some((row) => contrast(rgb(pixel(col, row)), pageColor) >= 3)) edgePixels++
      }
      // Count painted stroke pixels and measure them against the fill. Keep away from the box edge.
      let markPixels = 0
      let markContrast = 0
      if (markColor) {
        const expected = rgba(markColor)
        for (let row = Math.ceil(h * 0.2); row < h * 0.8; row++) for (let col = Math.ceil(w * 0.2); col < w * 0.8; col++) {
          const p = pixel(col, row)
          if (p.every((channel, i) => Math.abs(channel - expected[i]) <= 12)) {
            markPixels++
            markContrast = Math.max(markContrast, contrast(rgb(p), ground))
          }
        }
      }
      return { fill: rgba(fill), edge: rgba(edge), mark: markColor ? rgba(markColor) : null, markMask: mark?.maskImage,
        edgeRatio: contrast(edge, pageColor), markRatio: markColor && contrast(markColor, ground), edgePixels, markPixels, markContrast }
    }
    return sizes.flatMap((size) => states.map((state) => ({ size, state,
      component: read(board.querySelector(`[data-size=${size}] [data-component=${state}] [role=checkbox]`)!, false, state),
      native: read(board.querySelector(`[data-size=${size}] [data-native=${state}] input`)!, true, state),
    })))
  }, { png, variant, sizes, states })
}

for (const variant of variants) for (const scheme of schemes) {
  test(`${variant} skin: native and component checkbox geometry in ${scheme}`, async ({ page }) => {
    await open(page, variant, scheme)
    for (const size of sizes) {
      const row = page.locator(`[data-size=${size}]`)
      const box = row.locator('[data-component=checked] [role=checkbox]')
      const native = row.locator('[data-native=checked] input')
      await expect(native).toHaveCSS('appearance', 'none')
      expect((await native.boundingBox())!.width).toBe((await box.boundingBox())!.width)
      const radius = await box.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)
      await expect(native).toHaveCSS('border-top-left-radius', radius)
      if (variant === 'zen') {
        expect(radius).toBe('33%')
        await expect(box.locator('[data-slot=indicator]')).toHaveCSS('border-top-left-radius', radius)
      }
    }
    await expect(page.getByRole('checkbox', { name: 'Browser default' })).toHaveCSS('appearance', 'auto')
    const custom = page.getByRole('checkbox', { name: 'Native · 24 px' })
    await expect(custom).toHaveCSS('width', '24px')
    await expect(custom).toHaveCSS('height', '24px')
    if (variant === 'zen') await expect(custom).toHaveCSS('border-top-left-radius', '33%')
  })

  test(`${variant} skin: native and component checkbox paint and contrast in ${scheme}`, async ({ page }, info) => {
    await open(page, variant, scheme)
    const measures = await paint(page, variant)
    await info.attach('checkbox-contrast', { body: JSON.stringify(measures, null, 2), contentType: 'application/json' })
    for (const { size, state, component, native } of measures) {
      const name = `${size} ${state}`
      expect(native.fill, `${name} fill`).toEqual(component.fill)
      expect(native.edge, `${name} edge`).toEqual(component.edge)
      if (state === 'unchecked' || state === 'invalid') expect(native.mark, `${name} has no painted mark`).toBeNull()
      else expect(native.mark, `${name} mark`).toEqual(component.mark)
      if (state === 'disabled') continue
      for (const box of [component, native]) {
        expect(box.edgeRatio, `${name} edge contrast`).toBeGreaterThanOrEqual(3)
        expect(box.edgePixels, `${name} edge is painted`).toBeGreaterThanOrEqual(3)
        if (state === 'checked' || state === 'mixed') {
          expect(box.markRatio, `${name} mark contrast`).toBeGreaterThanOrEqual(3)
          expect(box.markPixels, `${name} mark is painted`).toBeGreaterThanOrEqual(3)
          expect(box.markContrast, `${name} painted mark contrast`).toBeGreaterThanOrEqual(3)
        }
      }
      if (variant === 'ink' && (state === 'checked' || state === 'mixed')) {
        expect(native.markMask, `${name} shares the pen mask`).not.toBe('none')
        expect(native.markMask, `${name} shares the pen mask`).toBe(component.markMask)
      }
    }
  })

  test(`${variant} skin: native checkbox interaction in ${scheme}`, async ({ page }) => {
    await open(page, variant, scheme)
    const board = page.locator('#checkbox-board')
    const input = page.getByRole('checkbox', { name: 'Native unchecked xl' })
    const feedback = () => input.evaluate((el, ink) => ink ? getComputedStyle(el, '::before').maskImage : getComputedStyle(el).boxShadow, variant === 'ink')
    await expect(input).toHaveCSS('cursor', 'pointer')
    const rest = await feedback()
    await input.hover()
    await settle(page)
    const hover = await feedback()
    expect(hover).not.toBe(rest)
    if (variant === 'zen') expect(hover.replace(/(?:rgba?|color)\([^)]*\)/g, '').split(',').every((shadow) => shadow.includes('inset'))).toBe(true)
    await page.mouse.down()
    try {
      await settle(page)
      expect(await feedback()).not.toBe(hover)
    } finally { await page.mouse.up() }
    await expect(input).toBeChecked()
    // Tab to a mixed native checkbox, then Space: its native keyboard activation clears indeterminate.
    const mixed = page.getByRole('checkbox', { name: 'Native mixed xl' })
    const disabled = page.getByRole('checkbox', { name: 'Native disabled xl' })
    await expect(disabled).toBeDisabled()
    await expect(disabled).not.toHaveCSS('cursor', 'pointer')
    await expect(mixed).toHaveJSProperty('indeterminate', true)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(mixed).toBeFocused()
    await expect(mixed).toHaveCSS('outline-style', 'solid')
    expect(await mixed.evaluate((el) => el.matches(':focus-visible'))).toBe(true)
    await page.keyboard.press('Space')
    await expect(mixed).toBeChecked()
    await expect(mixed).toHaveJSProperty('indeterminate', false)
    await expect(board.locator('[data-native=invalid] input').last()).toHaveAttribute('aria-invalid', 'true')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(mixed).toHaveCSS('transition-property', 'none')
    await page.emulateMedia({ media: 'print' })
    await expect(mixed).toHaveCSS('appearance', 'auto')
    await expect(mixed).toBeChecked()
  })

  test(`${variant} skin: native checkbox uses system widgets in forced colours (${scheme})`, async ({ page }) => {
    await open(page, variant, scheme)
    await page.emulateMedia({ forcedColors: 'active' })
    const checked = page.getByRole('checkbox', { name: 'Native checked xl' })
    const mixed = page.getByRole('checkbox', { name: 'Native mixed xl' })
    await expect(checked).toHaveCSS('appearance', 'auto')
    await expect(checked).toBeChecked()
    await expect(mixed).toHaveJSProperty('indeterminate', true)
    expect(await checked.evaluate((el) => getComputedStyle(el, '::after').content)).toBe('none')
    await expect(page.getByRole('checkbox', { name: 'Native invalid xl' })).toHaveCSS('outline-style', 'dashed')
  })

  if (process.env.ODS_CHECKBOX_PICTURES) test(`${variant} skin: checkbox board in ${scheme}`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Evidence uses the same browser in both phases')
    await open(page, variant, scheme)
    await page.evaluate(() => document.fonts.ready)
    await page.locator('#checkbox-board').screenshot({ path: join(process.env.ODS_CHECKBOX_PICTURES!, `${process.env.ODS_CHECKBOX_PHASE}-${variant}-${scheme}.png`), animations: 'disabled' })
  })
}
