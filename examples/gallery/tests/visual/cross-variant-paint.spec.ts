import { expect, test, type Page } from '@playwright/test'
import { applyTheme, CANONICAL_VARIANTS, resolvedColor, waitForThemePaint, type Mode } from './helpers'

const MODES: Mode[] = ['light', 'dark']

const TABLE = `
<div data-cv-fixture class="q-table__container q-table--horizontal-separator column no-wrap q-table__card q-table--flat">
  <div class="q-table__middle scroll"><table class="q-table"><tbody><tr><td class="q-table--col-auto-width">
    <div class="q-checkbox cursor-pointer no-outline row inline no-wrap items-center q-checkbox--dense" role="checkbox" aria-checked="true" data-cv="checkbox">
      <div class="q-checkbox__inner relative-position non-selectable q-checkbox__inner--truthy text-grey-8"><div class="q-checkbox__bg absolute"><svg class="q-checkbox__svg fit absolute-full" viewBox="0 0 24 24"><path class="q-checkbox__truthy" fill="none" d="M1.73,12.91 8.1,19.28 22.79,4.59"></path></svg></div></div>
    </div>
  </td><td>Row</td></tr></tbody></table></div>
  <div class="q-table__bottom row items-center justify-end"><div class="q-table__control">
    <button type="button" aria-label="Next page" data-cv="page-btn" class="q-btn q-btn-item non-selectable no-outline q-btn--flat q-btn--round text-grey-8 q-btn--actionable q-focusable q-hoverable q-btn--dense"><span class="q-focus-helper"></span><span class="q-btn__content text-center col items-center q-anchor--skip justify-center row"><i class="q-icon" aria-hidden="true">›</i></span></button>
  </div></div>
</div>`

const notification = (paint: string) => `
<div data-cv-fixture class="q-notifications__list q-notifications__list--top fixed column no-wrap items-center">
  <div class="q-notification row items-stretch q-notification--standard ${paint}" data-cv="notify">
    <div class="q-notification__wrapper row items-center"><div class="q-notification__content row items-center col"><div class="q-notification__message col">Saved</div></div>
    <div class="q-notification__actions row items-center col-auto"><button type="button" data-cv="notify-action" class="q-btn q-btn-item non-selectable no-outline q-btn--flat q-btn--rectangle text-white q-btn--actionable q-focusable q-hoverable"><span class="q-focus-helper"></span><span class="q-btn__content text-center col items-center q-anchor--skip justify-center row"><span class="block">Undo</span></span></button></div></div>
  </div>
</div>`

const HEADER = `
<header data-cv-fixture data-cv="header" class="q-header q-layout__section--marginal bg-primary text-white" style="position: static">
  <div class="q-toolbar row no-wrap items-center" data-cv="header-toolbar"><div class="q-toolbar__title ellipsis">Painted header</div></div>
</header>`

const RANGE = `
<div data-cv-fixture class="q-slider q-slider--h q-slider--inactive inline no-wrap column q-slider--enabled q-slider--editable q-range" style="width: 12rem; margin: 2rem">
  <div class="q-slider__track-container q-slider__track-container--h" role="slider" tabindex="0" aria-label="Range window" data-cv="range-track">
    <div class="q-slider__track relative-position"><div class="q-slider__inner absolute"></div><div class="q-slider__selection absolute" style="left: 20%; width: 50%"></div></div>
  </div>
</div>`

const dateField = (id: string, type: string, dense: boolean, start = false) => `
<label class="q-field row no-wrap items-start q-field--outlined q-input q-field--labeled${dense ? ' q-field--dense' : ''}${start ? ' qds-field--start' : ''}" style="width: ${start ? 28 : 16}rem; margin: 1rem">
  <div class="q-field__inner relative-position col self-stretch"><div class="q-field__control relative-position row no-wrap" tabindex="-1">
    <div class="q-field__control-container col relative-position row no-wrap q-anchor--skip">
      <div class="q-field__label no-pointer-events absolute ellipsis">${type} label</div>
      <input class="q-field__native q-placeholder" tabindex="0" data-cv="${id}" type="${type}" value="">
    </div></div></div></label>`
const DATES = `<div data-cv-fixture style="position: absolute; top: 0; left: 0; background: var(--qds-bg-canvas)">
${dateField('date', 'date', false)}${dateField('date-dense', 'date', true)}${dateField('time-dense', 'time', true)}${dateField('start-date-dense', 'date', true, true)}${dateField('start-time', 'time', false, true)}</div>`

// Resolves any computed colour through canvas, then composites the element's own and ancestor fills.
async function paint(page: Page, selector: string, property: 'color' | 'background-color' | 'border-top-color' | 'outline-color') {
  return page.locator(selector).first().evaluate((element, property) => {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
    const rgba = (value: string) => {
      ctx.clearRect(0, 0, 1, 1)
      ctx.fillStyle = '#000'
      ctx.fillStyle = value
      ctx.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
      return [r, g, b, a / 255]
    }
    const over = (top: number[], below: number[]) => {
      const alpha = top[3] + below[3] * (1 - top[3])
      return [0, 1, 2].map(i => (top[i] * top[3] + below[i] * below[3] * (1 - top[3])) / alpha).concat(alpha)
    }
    const layers: number[][] = []
    for (let node: Element | null = element; node; node = node.parentElement) {
      const fill = rgba(getComputedStyle(node).backgroundColor)
      if (fill[3] > 0) layers.push(fill)
      if (fill[3] >= 1) break
    }
    const backdrop = layers.reduceRight((below, top) => over(top, below), [255, 255, 255, 1])
    const value = property === 'background-color' ? backdrop : over(rgba(getComputedStyle(element).getPropertyValue(property)), backdrop)
    const channel = (v: number) => { const n = v / 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4 }
    const luminance = (c: number[]) => 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2])
    return { value, luminance: luminance(value), backdropLuminance: luminance(backdrop) }
  }, property)
}

const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

async function mount(page: Page, html: string) {
  await page.evaluate(html => {
    document.querySelectorAll('[data-cv-fixture]').forEach(node => node.remove())
    document.body.insertAdjacentHTML('beforeend', html)
  }, html)
}

test.describe('cross-variant paint', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
  })

  test('QTable default grey-8 selection and pagination keep 3:1 on the table surface', async ({ page }) => {
    for (const mode of MODES) for (const variant of CANONICAL_VARIANTS) {
      await applyTheme(page, mode, variant)
      await mount(page, TABLE)
      const surface = await paint(page, '[data-cv-fixture]', 'background-color')
      if (variant === 'ink') {
        // Ink draws the box and its tick over a hidden glyph.
        for (const pseudo of ['::before', '::after']) {
          const pen = await page.locator('[data-cv="checkbox"] .q-checkbox__bg').evaluate((el, pseudo) => getComputedStyle(el, pseudo).backgroundColor, pseudo)
          expect.soft(pen, `${mode}/ink checkbox ${pseudo} is drawn in ink`).toBe(await resolvedColor(page, '--qds-fg-strong'))
        }
        const icon = await paint(page, '[data-cv="page-btn"] .q-icon', 'color')
        expect.soft(ratio(icon.luminance, surface.luminance), `${mode}/ink pagination icon vs table`).toBeGreaterThanOrEqual(3)
        continue
      }
      const fill = await paint(page, '[data-cv="checkbox"] .q-checkbox__bg', 'background-color')
      const edge = await paint(page, '[data-cv="checkbox"] .q-checkbox__bg', 'border-top-color')
      const icon = await paint(page, '[data-cv="page-btn"] .q-icon', 'color')
      const mark = Math.max(ratio(fill.luminance, surface.luminance), ratio(edge.luminance, surface.luminance))
      expect.soft(mark, `${mode}/${variant} selected checkbox mark vs table`).toBeGreaterThanOrEqual(3)
      const check = await paint(page, '[data-cv="checkbox"] .q-checkbox__svg', 'color')
      expect.soft(ratio(check.luminance, check.backdropLuminance), `${mode}/${variant} check glyph vs checkbox fill`).toBeGreaterThanOrEqual(3)
      expect.soft(ratio(icon.luminance, surface.luminance), `${mode}/${variant} pagination icon vs table`).toBeGreaterThanOrEqual(3)
    }
  })

  test('Notify actions coloured white stay legible on the repainted toast', async ({ page }) => {
    for (const mode of MODES) for (const variant of CANONICAL_VARIANTS) {
      await applyTheme(page, mode, variant)
      for (const toast of ['text-white', 'bg-positive text-white', 'bg-negative text-white']) {
        await mount(page, notification(toast))
        const action = await paint(page, '[data-cv="notify-action"] .block', 'color')
        expect.soft(ratio(action.luminance, action.backdropLuminance), `${mode}/${variant} "${toast}" toast action`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  test('QRange drag-only track shows a visible keyboard focus ring', async ({ page }) => {
    for (const mode of MODES) for (const variant of CANONICAL_VARIANTS) {
      await applyTheme(page, mode, variant)
      await mount(page, RANGE)
      await page.keyboard.press('Shift')
      await page.locator('[data-cv="range-track"]').focus()
      await waitForThemePaint(page)
      const ring = await page.locator('[data-cv="range-track"]').evaluate(el => {
        const style = getComputedStyle(el)
        return { focusVisible: el.matches(':focus-visible'), style: style.outlineStyle, width: parseFloat(style.outlineWidth) }
      })
      expect.soft(ring.focusVisible, `${mode}/${variant} track takes keyboard focus`).toBe(true)
      expect.soft(ring.style, `${mode}/${variant} drag track outline`).not.toBe('none')
      expect.soft(ring.width, `${mode}/${variant} drag track outline width`).toBeGreaterThanOrEqual(1)
      const edge = await paint(page, '[data-cv="range-track"]', 'outline-color')
      expect.soft(ratio(edge.luminance, edge.backdropLuminance), `${mode}/${variant} drag track ring contrast`).toBeGreaterThanOrEqual(3)
    }
  })

  test('native date and time labels never sit on their format text', async ({ page }) => {
    for (const mode of MODES) for (const variant of CANONICAL_VARIANTS) {
      await applyTheme(page, mode, variant)
      await mount(page, DATES)
      for (const id of ['date', 'date-dense', 'time-dense', 'start-date-dense', 'start-time']) {
        // Overlap (px) between the label box and the input's value line, centred between its paddings.
        const overlap = await page.locator(`[data-cv="${id}"]`).evaluate((input) => {
          const label = input.previousElementSibling!.getBoundingClientRect()
          const field = input.getBoundingClientRect()
          const style = getComputedStyle(input)
          const middle = (field.top + parseFloat(style.paddingTop) + field.bottom - parseFloat(style.paddingBottom)) / 2
          const half = parseFloat(style.lineHeight) / 2
          if (!Number.isFinite(half)) throw new Error('line-height must resolve to px')
          const x = Math.min(label.right, field.right) - Math.max(label.left, field.left)
          const y = Math.min(label.bottom, middle + half) - Math.max(label.top, middle - half)
          return x > 0 && y > 0 ? Math.min(x, y) : 0
        })
        expect.soft(overlap, `${mode}/${variant} ${id}: label clears the format text`).toBeLessThanOrEqual(2)
      }
    }
  })

  // Zen, glass and ink resolve role-filled chrome to the role's on-fill ink by design.
  test('toolbars inside author-painted headers keep the author ink', async ({ page }) => {
    for (const mode of MODES) for (const variant of CANONICAL_VARIANTS) {
      await applyTheme(page, mode, variant)
      await mount(page, HEADER)
      if (variant === 'zen' || variant === 'glass' || variant === 'ink') {
        const title = await paint(page, '[data-cv="header-toolbar"] .q-toolbar__title', 'color')
        expect.soft(ratio(title.luminance, title.backdropLuminance), `${mode}/${variant} header toolbar text`).toBeGreaterThanOrEqual(4.5)
        continue
      }
      const header = await page.locator('[data-cv="header"]').evaluate(el => getComputedStyle(el).color)
      const toolbar = await page.locator('[data-cv="header-toolbar"]').evaluate(el => getComputedStyle(el).color)
      expect.soft(header, `${mode}/${variant} author text utility`).toBe('rgb(255, 255, 255)')
      expect.soft(toolbar, `${mode}/${variant} header toolbar ink`).toBe(header)
    }
  })
})
