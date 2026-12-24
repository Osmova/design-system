import { expect, test, type Page } from '@playwright/test'
import { CANONICAL_VARIANTS, applyTheme, coarsePointer, waitForThemePaint } from './helpers'

const EMPTY = '[data-test="qds-forms-required-aria"] .q-field'
const VALUE = '[data-test="qds-forms-required"] .q-field'
const ICON = '[data-test="qds-forms-kbd"] .q-field'
const FILLED = '[data-test="qds-forms-variant-filled-default"]'
const AFFECTED = /ods-fields?--label-\S+/g

async function read(page: Page, selector: string) {
  await waitForThemePaint(page)
  return page.locator(selector).evaluate((field) => {
    const box = (part: string) => field.querySelector(part)!.getBoundingClientRect()
    const label = box('.q-field__label')
    const control = box('.q-field__control')
    const native = field.querySelector('.q-field__native')!
    const style = getComputedStyle(native)
    const top = native.getBoundingClientRect().top + parseFloat(style.paddingTop)
    const height = native.getBoundingClientRect().bottom - parseFloat(style.paddingBottom) - top
    return {
      gap: control.top - label.bottom,
      fromTop: label.top + label.height / 2 - control.top,
      fromMiddle: label.top + label.height / 2 - (control.top + control.height / 2),
      start: label.left - control.left,
      inside: label.top - control.top,
      overValue: label.bottom - (top + (height - parseFloat(style.lineHeight)) / 2),
      height: control.height,
    }
  })
}

const setBody = (page: Page, names: string) => page.evaluate(([value, pattern]) => {
  document.body.className = `${document.body.className.replace(new RegExp(pattern, 'g'), '')} ${value}`
}, [names, AFFECTED.source])

for (const variant of CANONICAL_VARIANTS) {
  test(`${variant}: label positions and motion`, async ({ page }) => {
    await page.goto('/#forms')
    await applyTheme(page, 'light', variant)

    const across = !['win', 'shadcn', 'ink'].includes(variant)
    const byDefault = await read(page, VALUE)
    if (across) expect.soft(Math.abs(byDefault.fromTop), 'default: across the border').toBeLessThanOrEqual(1.5)
    else expect.soft(byDefault.gap, 'default: above the control').toBeGreaterThanOrEqual(0)

    const above = await read(page, FILLED)
    await setBody(page, 'ods-fields--label-static')
    const still = await read(page, FILLED)
    expect.soft(still.gap, 'static alone: a label above stays above').toBeCloseTo(above.gap, 0)
    expect.soft(still.start, 'static alone: a label above keeps its start edge').toBeCloseTo(above.start, 0)

    await setBody(page, 'ods-fields--label-top')
    for (const field of [EMPTY, VALUE, ICON]) {
      const top = await read(page, field)
      expect.soft(top.gap, `top: ${field} clears the control`).toBeGreaterThanOrEqual(0)
      expect.soft(Math.abs(top.start), `top: ${field} starts at the control edge`).toBeLessThanOrEqual(1)
    }

    await setBody(page, 'ods-fields--label-border')
    expect.soft(Math.abs((await read(page, VALUE)).fromTop), 'border: centred on the edge').toBeLessThanOrEqual(1.5)
    expect.soft(Math.abs((await read(page, EMPTY)).fromMiddle), 'border: rests in the middle when empty').toBeLessThanOrEqual(1.5)
    await page.locator(`${EMPTY} input`).focus()
    expect.soft(Math.abs((await read(page, EMPTY)).fromTop), 'border: moves to the edge on focus').toBeLessThanOrEqual(1.5)
    await page.locator(`${EMPTY} input`).blur()

    await setBody(page, 'ods-fields--label-border ods-fields--label-static')
    expect.soft(Math.abs((await read(page, EMPTY)).fromTop), 'static: stays on the edge when empty').toBeLessThanOrEqual(1.5)

    await setBody(page, 'ods-fields--label-inside')
    const inside = await read(page, VALUE)
    expect.soft(inside.inside, 'inside: below the top edge').toBeGreaterThanOrEqual(1)
    expect.soft(inside.overValue, 'inside: above the value').toBeLessThanOrEqual(2)

    await setBody(page, 'ods-fields--label-top ods-fields--label-animated')
    expect.soft(Math.abs((await read(page, EMPTY)).fromMiddle), 'top, animated: rests in the middle').toBeLessThanOrEqual(1.5)
    expect.soft((await read(page, VALUE)).gap, 'top, animated: above with a value').toBeGreaterThanOrEqual(0)

    await page.locator(EMPTY).evaluate((field) => field.classList.add('ods-field--label-border', 'ods-field--label-static'))
    expect.soft(Math.abs((await read(page, EMPTY)).fromTop), 'a field class wins over its ancestor').toBeLessThanOrEqual(1.5)
  })
}

// Contrast of the label against the surface it is drawn on: the page around the field, or the control when it sits inside.
const contrast = (page: Page, id: string, inside = false) => page.locator(`#${id} .q-field__label`).evaluate((label, inside) => {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  const rgba = (value: string) => {
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = value
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    return [r, g, b, a / 255]
  }
  const luminance = (color: number[]) => {
    const [r, g, b] = color.map(value => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const fills: number[][] = []
  const start = inside ? label.closest('.q-field__control') : label.closest('.q-field')!.parentElement
  for (let node: Element | null = start; node; node = node.parentElement) fills.push(rgba(getComputedStyle(node).backgroundColor))
  const below = fills.reverse().reduce((base, fill) => base.map((value, i) => fill[i] * fill[3] + value * (1 - fill[3])), [255, 255, 255])
  const [a, b] = [luminance(rgba(getComputedStyle(label).color).slice(0, 3)), luminance(below)]
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}, inside)

for (const variant of CANONICAL_VARIANTS) for (const mode of ['light', 'dark'] as const) {
  test(`${variant}/${mode}: labels on coloured surfaces, joined buttons and start hints`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/#forms')
    await applyTheme(page, mode, variant)
    await page.evaluate(() => {
      const field = (hook: string, names = '', fill = '') => {
        const source = document.querySelector(`[data-test="${hook}"]`)!
        const clone = (source.matches('.q-field') ? source : source.querySelector('.q-field')!).cloneNode(true) as HTMLElement
        if (names) clone.classList.add(...names.split(' '))
        if (fill) clone.querySelector('.q-field__control')!.classList.add(...fill.split(' '))
        return clone
      }
      const box = (id: string, names: string, ...children: Element[]) => {
        const element = document.createElement('div')
        element.id = id
        element.className = names
        element.append(...children)
        return element
      }
      const [filled, outlined, fill] = ['qds-forms-variant-filled-default', 'qds-forms-variant-outlined-default', 'bg-primary text-white']
      const button = () => document.querySelector('.q-page .q-btn, main .q-btn')!.cloneNode(true) as Element
      const host = box('label-surfaces', '',
        box('on-role', fill, field(filled)),
        box('on-dark', 'bg-dark text-white', field(filled)),
        box('own-fill', '', field(filled, '', fill)),
        box('own-fill-inside', '', field(filled, 'ods-field--label-inside q-field--float', fill)),
        box('white-in-role', 'bg-primary', box('white', 'bg-white', field(filled))),
        box('card-in-role', 'bg-primary', box('card', 'q-card', field(filled))),
        box('banner', `q-banner ${fill}`, field(filled)),
        box('surface-in-role', 'bg-primary', box('surface', 'ods-surface', field(filled))),
        box('start-on-role', fill, field(filled, 'ods-field--start')),
        box('start-own-fill', '', field(filled, 'ods-field--start', fill)),
        box('moving-rest', `${fill} ods-fields--label-top ods-fields--label-animated`, field('qds-forms-required-aria')),
        box('moving-up', `${fill} ods-fields--label-animated`, field(filled, 'q-field--float')),
        box('start', '', field('qds-forms-modifier-label-slot', 'ods-field--start')),
        box('join', 'ods-field-group', field(filled), button()),
        box('join-top', 'ods-fields--label-top', box('join-top-group', 'ods-field-group', field(outlined), button())),
        box('join-lg', 'ods-field-group', field(filled, 'ods-field--lg'), button()),
        box('join-inside', 'ods-field-group', field(filled, 'ods-field--label-inside'), button()))
      host.style.cssText = 'position: absolute; inset: 0 auto auto 0; z-index: 9999; width: 640px; background: var(--ods-bg-canvas)'
      document.body.append(host)
    })
    await waitForThemePaint(page)

    const outside = ['on-role', 'on-dark', 'own-fill', 'banner', 'start-on-role', 'start-own-fill', 'moving-up']
    // A white fill in dark mode, and a translucent win card on a light role, are the author's own pairs.
    if (mode === 'light') outside.push('white-in-role')
    // Ink turns every tint over inside a primary block, a plain surface included.
    if (variant !== 'ink') outside.push('surface-in-role')
    if (mode === 'light' || variant !== 'win') outside.push('card-in-role')
    for (const id of outside) {
      expect.soft(await contrast(page, id), `${id}: label contrast`).toBeGreaterThanOrEqual(4.5)
    }
    if (variant !== 'shadcn' && variant !== 'win') expect.soft(await contrast(page, 'moving-rest', true), 'moving-rest: label contrast').toBeGreaterThanOrEqual(4.5)
    expect.soft(await contrast(page, 'own-fill-inside', true), 'own-fill-inside: label contrast').toBeGreaterThanOrEqual(4.5)

    const edges = (id: string, part: string) => page.locator(`#${id} ${part}`).first().evaluate((element) => {
      const { top, right, bottom, left } = element.getBoundingClientRect()
      return { top, right, bottom, left }
    })
    const start = await edges('start', '.q-field__label')
    expect.soft(start.right, 'start: label and hint stay beside the control').toBeLessThanOrEqual((await edges('start', '.q-field__control')).left)
    for (const id of ['join', 'join-top', 'join-lg', 'join-inside']) {
      const control = await edges(id, '.q-field__control')
      const button = await edges(id, '.q-btn')
      expect.soft(Math.abs(button.top - control.top), `${id}: button top on the control`).toBeLessThanOrEqual(1)
      expect.soft(Math.abs(button.bottom - control.bottom), `${id}: button bottom on the control`).toBeLessThanOrEqual(1)
    }
  })
}

test('win: a static class holds the older floating fields in position', async ({ page }) => {
  await page.goto('/#forms')
  await applyTheme(page, 'light', 'win')
  await setBody(page, 'ods-fields--label-static')
  expect.soft(Math.abs((await read(page, '[data-test="qds-forms-modifier-float"] .q-field')).fromTop), 'float: on the edge').toBeLessThanOrEqual(1.5)
  const stacked = await read(page, '[data-test="qds-forms-modifier-stacked-animated"] .q-field')
  expect.soft(stacked.inside, 'stacked: below the top edge').toBeGreaterThanOrEqual(1)
  expect.soft(stacked.fromMiddle, 'stacked: above the middle').toBeLessThan(-4)
})

for (const variant of ['ink', 'one', 'term'] as const) {
  test(`${variant}: a labelled field keeps the standard control height`, async ({ page }) => {
    await page.goto('/#forms')
    await applyTheme(page, 'light', variant)
    const { height } = await read(page, FILLED)
    const expected = await page.locator(FILLED).evaluate((field) => {
      const probe = document.createElement('div')
      probe.style.height = 'var(--ods-field-size-md)'
      field.append(probe)
      const size = probe.getBoundingClientRect().height
      probe.remove()
      return size
    })
    expect(height).toBeCloseTo(expected, 0)
  })
}

for (const mode of ['light', 'dark'] as const) {
  test(`zen/${mode}: a custom standout colour keeps its ink on a label inside`, async ({ page }) => {
    await page.goto('/#forms')
    await applyTheme(page, mode, 'zen')
    await page.evaluate(() => {
      const source = document.querySelector('[data-test="qds-forms-variant-standout-default"]')!
      const host = document.createElement('div')
      host.id = 'label-surfaces'
      for (const position of ['inside', 'top']) {
        const box = document.createElement('div')
        box.id = `standout-${position}`
        const field = (source.matches('.q-field') ? source : source.querySelector('.q-field')!).cloneNode(true) as HTMLElement
        field.classList.add('q-field--focused', 'q-field--float', 'q-field--highlighted', `ods-field--label-${position}`)
        const control = field.querySelector<HTMLElement>('.q-field__control')!
        control.classList.add('text-white')
        control.style.setProperty('background', 'rgb(0, 90, 80)', 'important')
        box.append(field)
        host.append(box)
      }
      host.style.cssText = 'position: absolute; inset: 0 auto auto 0; z-index: 9999; width: 320px; background: var(--ods-bg-canvas)'
      document.body.append(host)
    })
    await waitForThemePaint(page)
    expect.soft(await contrast(page, 'standout-inside', true), 'inside: label on the custom colour').toBeGreaterThanOrEqual(4.5)
    expect.soft(await contrast(page, 'standout-top'), 'above: label on the page').toBeGreaterThanOrEqual(4.5)
  })
}

test('touch: field icon actions are at least 24px both ways', async ({ page }) => {
  await page.goto('/#forms')
  test.skip(!(await coarsePointer(page)), 'touch only')
  for (const variant of CANONICAL_VARIANTS) {
    await applyTheme(page, 'light', variant)
    const sizes = await page.locator('.q-field__marginal .q-field__focusable-action:visible').evaluateAll(icons => icons.map((icon) => {
      const { width, height } = icon.getBoundingClientRect()
      return Math.min(width, height)
    }))
    expect(sizes.length).toBeGreaterThan(0)
    expect.soft(Math.min(...sizes), variant).toBeGreaterThanOrEqual(24)
  }
})

test('a row leaves buttons and button groups at their own height', async ({ page }) => {
  await page.goto('/#components')
  await applyTheme(page, 'light', 'win')
  const heights = await page.evaluate(() => {
    const row = document.createElement('div')
    row.className = 'row'
    row.innerHTML = '<div style="height: 90px; width: 20px"></div>'
      + '<button class="q-btn q-btn-item non-selectable no-outline q-btn--standard q-btn--rectangle">A</button>'
      + '<div class="q-btn-dropdown--split no-wrap q-btn-group row q-btn-group--standard inline"><button class="q-btn q-btn-item q-btn--standard q-btn--rectangle">B</button></div>'
      + '<button class="q-btn q-btn-item q-btn--standard q-btn--rectangle self-stretch">C</button>'
      + '<div class="q-btn-group row no-wrap q-btn-group--standard inline q-btn-group--stretch"><button class="q-btn q-btn-item q-btn--standard q-btn--rectangle">D</button></div>'
    document.querySelector('.q-page')!.append(row)
    return [...row.children].map(child => child.getBoundingClientRect().height)
  })
  expect(heights[1]).toBeLessThan(60)
  expect(heights[2]).toBeCloseTo(heights[1], 0)
  expect(heights.slice(3), 'stretch is kept').toEqual([90, 90])
})

for (const variant of CANONICAL_VARIANTS) for (const mode of ['light', 'dark'] as const) {
  test(`${variant}/${mode}: an error label stays readable around a role-coloured control`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/#forms')
    await applyTheme(page, mode, variant)
    const ids = await page.evaluate(() => {
      const host = document.createElement('div')
      host.id = 'label-surfaces'
      host.style.cssText = 'position: absolute; inset: 0 auto auto 0; z-index: 9999; width: 640px; background: var(--ods-bg-canvas)'
      const ids: string[] = []
      for (const style of ['outlined', 'filled', 'standout']) for (const role of ['primary', 'negative']) for (const state of ['rest', 'focused']) for (const position of ['default', 'top', 'inside', 'start']) {
        const source = document.querySelector(`[data-test="qds-forms-variant-${style}-default"]`)!
        const field = (source.matches('.q-field') ? source : source.querySelector('.q-field')!).cloneNode(true) as HTMLElement
        field.classList.add('q-field--error', 'q-field--float')
        if (state === 'focused') field.classList.add('q-field--focused', 'q-field--highlighted')
        if (position === 'start') field.classList.add('ods-field--start')
        else if (position !== 'default') field.classList.add(`ods-field--label-${position}`)
        field.querySelector('.q-field__control')!.classList.add(`bg-${role}`)
        const box = document.createElement('div')
        box.id = [style, role, state, position].join('-')
        box.append(field)
        host.append(box)
        ids.push(box.id)
      }
      document.body.append(host)
      return ids
    })
    await waitForThemePaint(page)
    for (const id of ids) expect.soft(await contrast(page, id, id.endsWith('inside')), id).toBeGreaterThanOrEqual(4.5)
  })
}
