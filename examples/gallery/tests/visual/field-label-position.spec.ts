import { expect, test, type Page } from '@playwright/test'
import { CANONICAL_VARIANTS, applyTheme, coarsePointer, waitForThemePaint } from './helpers'

const EMPTY = '[data-test="qds-forms-required-aria"] .q-field'
const VALUE = '[data-test="qds-forms-required"] .q-field'
const ICON = '[data-test="qds-forms-kbd"] .q-field'
const FILLED = '[data-test="qds-forms-variant-filled-default"]'
const AFFECTED = /qds-fields?--label-\S+/g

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
    await setBody(page, 'qds-fields--label-static')
    const still = await read(page, FILLED)
    expect.soft(still.gap, 'static alone: a label above stays above').toBeCloseTo(above.gap, 0)
    expect.soft(still.start, 'static alone: a label above keeps its start edge').toBeCloseTo(above.start, 0)

    await setBody(page, 'qds-fields--label-top')
    for (const field of [EMPTY, VALUE, ICON]) {
      const top = await read(page, field)
      expect.soft(top.gap, `top: ${field} clears the control`).toBeGreaterThanOrEqual(0)
      expect.soft(Math.abs(top.start), `top: ${field} starts at the control edge`).toBeLessThanOrEqual(1)
    }

    await setBody(page, 'qds-fields--label-border')
    expect.soft(Math.abs((await read(page, VALUE)).fromTop), 'border: centred on the edge').toBeLessThanOrEqual(1.5)
    expect.soft(Math.abs((await read(page, EMPTY)).fromMiddle), 'border: rests in the middle when empty').toBeLessThanOrEqual(1.5)
    await page.locator(`${EMPTY} input`).focus()
    expect.soft(Math.abs((await read(page, EMPTY)).fromTop), 'border: moves to the edge on focus').toBeLessThanOrEqual(1.5)
    await page.locator(`${EMPTY} input`).blur()

    await setBody(page, 'qds-fields--label-border qds-fields--label-static')
    expect.soft(Math.abs((await read(page, EMPTY)).fromTop), 'static: stays on the edge when empty').toBeLessThanOrEqual(1.5)

    await setBody(page, 'qds-fields--label-inside')
    const inside = await read(page, VALUE)
    expect.soft(inside.inside, 'inside: below the top edge').toBeGreaterThanOrEqual(1)
    expect.soft(inside.overValue, 'inside: above the value').toBeLessThanOrEqual(2)

    await setBody(page, 'qds-fields--label-top qds-fields--label-animated')
    expect.soft(Math.abs((await read(page, EMPTY)).fromMiddle), 'top, animated: rests in the middle').toBeLessThanOrEqual(1.5)
    expect.soft((await read(page, VALUE)).gap, 'top, animated: above with a value').toBeGreaterThanOrEqual(0)

    await page.locator(EMPTY).evaluate((field) => field.classList.add('qds-field--label-border', 'qds-field--label-static'))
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
        box('own-fill-inside', '', field(filled, 'qds-field--label-inside q-field--float', fill)),
        box('white-in-role', 'bg-primary', box('white', 'bg-white', field(filled))),
        box('card-in-role', 'bg-primary', box('card', 'q-card', field(filled))),
        box('banner', `q-banner ${fill}`, field(filled)),
        box('surface-in-role', 'bg-primary', box('surface', 'qds-surface', field(filled))),
        box('start-on-role', fill, field(filled, 'qds-field--start')),
        box('start-own-fill', '', field(filled, 'qds-field--start', fill)),
        box('moving-rest', `${fill} qds-fields--label-top qds-fields--label-animated`, field('qds-forms-required-aria')),
        box('moving-up', `${fill} qds-fields--label-animated`, field(filled, 'q-field--float')),
        box('start', '', field('qds-forms-modifier-label-slot', 'qds-field--start')),
        box('join', 'qds-field-group', field(filled), button()),
        box('join-top', 'qds-fields--label-top', box('join-top-group', 'qds-field-group', field(outlined), button())),
        box('join-lg', 'qds-field-group', field(filled, 'qds-field--lg'), button()),
        box('join-inside', 'qds-field-group', field(filled, 'qds-field--label-inside'), button()))
      host.style.cssText = 'position: absolute; inset: 0 auto auto 0; z-index: 9999; width: 640px; background: var(--qds-bg-canvas)'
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
  await setBody(page, 'qds-fields--label-static')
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
      probe.style.height = 'var(--qds-field-size-md)'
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
        field.classList.add('q-field--focused', 'q-field--float', 'q-field--highlighted', `qds-field--label-${position}`)
        const control = field.querySelector<HTMLElement>('.q-field__control')!
        control.classList.add('text-white')
        control.style.setProperty('background', 'rgb(0, 90, 80)', 'important')
        box.append(field)
        host.append(box)
      }
      host.style.cssText = 'position: absolute; inset: 0 auto auto 0; z-index: 9999; width: 320px; background: var(--qds-bg-canvas)'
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
      host.style.cssText = 'position: absolute; inset: 0 auto auto 0; z-index: 9999; width: 640px; background: var(--qds-bg-canvas)'
      const ids: string[] = []
      for (const style of ['outlined', 'filled', 'standout']) for (const role of ['primary', 'negative']) for (const state of ['rest', 'focused']) for (const position of ['default', 'top', 'inside', 'start']) {
        const source = document.querySelector(`[data-test="qds-forms-variant-${style}-default"]`)!
        const field = (source.matches('.q-field') ? source : source.querySelector('.q-field')!).cloneNode(true) as HTMLElement
        field.classList.add('q-field--error', 'q-field--float')
        if (state === 'focused') field.classList.add('q-field--focused', 'q-field--highlighted')
        if (position === 'start') field.classList.add('qds-field--start')
        else if (position !== 'default') field.classList.add(`qds-field--label-${position}`)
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

for (const variant of CANONICAL_VARIANTS) for (const mode of ['light', 'dark'] as const) {
  test(`${variant}/${mode}: outlined and error labels on role-coloured surfaces`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/#forms')
    await applyTheme(page, mode, variant)
    const ids = await page.evaluate(() => {
      const host = document.createElement('div')
      host.id = 'label-surfaces'
      host.style.cssText = 'position: absolute; inset: 0 auto auto 0; z-index: 9999; width: 640px; background: var(--qds-bg-canvas)'
      const ids: string[] = []
      const add = (id: string, hook: string, surface: string, fill: string, names: string[]) => {
        const source = document.querySelector(`[data-test="${hook}"]`)!
        const field = (source.matches('.q-field') ? source : source.querySelector('.q-field')!).cloneNode(true) as HTMLElement
        field.classList.add('q-field--float', ...names)
        if (fill) field.querySelector('.q-field__control')!.classList.add(fill)
        const box = document.createElement('div')
        box.id = id
        box.className = surface
        box.append(field)
        host.append(box)
        ids.push(id)
      }
      const focus = ['q-field--focused', 'q-field--highlighted']
      for (const style of ['outlined', 'filled', 'standout']) for (const [state, names] of Object.entries({ rest: [], focused: focus, error: ['q-field--error'], 'error-focused': ['q-field--error', ...focus] })) {
        const hook = `qds-forms-variant-${style}-default`
        for (const surface of ['primary', 'negative', 'dark']) for (const position of ['default', 'top', 'start']) {
          const extra = position === 'top' ? ['qds-field--label-top'] : position === 'start' ? ['qds-field--start'] : []
          add([style, state, surface, position].join('-'), hook, `bg-${surface} text-white`, '', [...names, ...extra])
        }
        if (state.startsWith('error')) add(`${style}-${state}-animated`, hook, 'bg-primary text-white', '', [...names, 'qds-field--label-top', 'qds-field--label-animated'])
        add(`${style}-${state}-own-fill`, hook, '', 'bg-primary', names)
      }
      document.body.append(host)
      return ids
    })
    await waitForThemePaint(page)
    for (const id of ids) {
      const inside = await page.locator(`#${id}`).evaluate((box) => {
        const label = box.querySelector('.q-field__label')!.getBoundingClientRect()
        const control = box.querySelector('.q-field__control')!.getBoundingClientRect()
        return label.bottom > control.top + 1 && label.right > control.left
      })
      expect.soft(inside, `${id}: label clears the control`).toBe(false)
      expect.soft(await contrast(page, id), `${id}: label contrast`).toBeGreaterThanOrEqual(4.5)
    }
  })
}

for (const variant of CANONICAL_VARIANTS) for (const mode of ['light', 'dark'] as const) {
  test(`${variant}/${mode}: a whole field reads on a role colour`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/#forms')
    await applyTheme(page, mode, variant)
    const measured = await page.evaluate(() => {
      const still = document.createElement('style')
      still.textContent = '#role-fields * { transition: none !important; animation: none !important }'
      document.head.append(still)
      const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!
      const paint = (colors: string[]) => {
        for (const color of ['white', ...colors]) { ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1) }
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map(v => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const contrast = (color: string, on: Element) => {
        const fills: string[] = []
        for (let node: Element | null = on; node; node = node.parentElement) fills.unshift(getComputedStyle(node).backgroundColor)
        const [dark, light] = [paint(fills), paint([...fills, color])].sort((a, b) => a - b)
        return (light + 0.05) / (dark + 0.05)
      }
      const host = document.createElement('div')
      host.id = 'role-fields'
      host.style.cssText = 'position: absolute; inset: 0 auto auto 0; z-index: 9999; width: 640px; background: var(--qds-bg-canvas)'
      document.body.append(host)
      const result: Record<string, number> = {}
      const positions: Record<string, string[]> = { default: ['', ''], inside: ['qds-fields--label-inside', ''], animated: ['qds-fields--label-animated', ''], 'top-in-inside': ['qds-fields--label-inside', 'qds-field--label-top'] }
      const states: Record<string, string[]> = { rest: [], focused: ['q-field--focused', 'q-field--highlighted'], error: ['q-field--error'] }
      for (const style of ['outlined', 'filled', 'standout', 'standard']) for (const role of ['primary', 'negative', 'dark'])
        for (const [position, [form, own]] of Object.entries(positions)) for (const [state, names] of Object.entries(states)) for (const filled of [true, false]) for (const target of ['surface', 'control', 'white']) {
          const source = document.querySelector(`[data-test="qds-forms-variant-${style}-default"]`)!
          const field = (source.matches('.q-field') ? source : source.querySelector('.q-field')!).cloneNode(true) as HTMLElement
          field.classList.toggle('q-field--float', filled || state === 'focused')
          field.classList.add(...names, ...(own ? [own] : []))
          field.querySelector('.q-field__bottom')?.remove()
          field.querySelector('.q-field__inner')!.insertAdjacentHTML('beforeend', '<div class="q-field__bottom row"><div class="q-field__messages col">Message</div></div>')
          const control = field.querySelector('.q-field__control')!
          const box = document.createElement('div')
          if (target === 'surface') box.className = `bg-${role} text-white`
          else if (target === 'white') box.className = 'bg-white'
          else control.classList.add(`bg-${role}`)
          box.append(field)
          const wrap = document.createElement('div')
          wrap.className = target === 'white' ? `bg-${role} ${form}` : form
          wrap.append(box)
          host.append(wrap)
          const label = field.querySelector('.q-field__label')!
          const [l, c] = [label.getBoundingClientRect(), control.getBoundingClientRect()]
          const id = [style, role, target, position, state, filled ? 'value' : 'empty'].join(' ')
          // Glass keeps its translucent wells on author white in dark mode, as in 0.13.
          if (target !== 'white' || position !== 'inside' || !document.body.matches('.qds-variant-glass.qds-theme-dark')) result[`${id}: label`] = contrast(getComputedStyle(label).color, l.top + l.height / 2 > c.top + 2 ? control : box)
          if (target !== 'white') result[`${id}: value`] = contrast(getComputedStyle(field.querySelector('.q-field__native')!).color, control)
          result[`${id}: message`] = contrast(getComputedStyle(field.querySelector('.q-field__messages')!).color, box)
          wrap.remove()
        }
      return result
    })
    expect(Object.keys(measured)).toHaveLength(variant === 'glass' && mode === 'dark' ? 2232 : 2304)
    // The default error red on its own light fill is 4.47:1 on any page.
    expect(Object.entries(measured).filter(([, ratio]) => ratio < 4.45).map(([id, ratio]) => `${id} ${ratio.toFixed(2)}`)).toEqual([])
  })
}

for (const variant of CANONICAL_VARIANTS) {
  test(`${variant}: a focused standout field is not white in dark mode`, async ({ page }) => {
    await page.goto('/#forms')
    await applyTheme(page, 'dark', variant)
    const field = page.locator('.q-field[data-test="qds-forms-variant-standout-default"], [data-test="qds-forms-variant-standout-default"] .q-field').first()
    await field.locator('input').focus()
    await expect(field).toHaveClass(/q-field--highlighted/)
    await waitForThemePaint(page)
    expect(await field.locator('.q-field__control').evaluate(control => getComputedStyle(control).backgroundColor)).not.toBe('rgb(255, 255, 255)')
  })
}

for (const variant of ['default', 'win', 'ink', 'one', 'term', 'shadcn', 'zen', 'glass'] as const) for (const mode of ['light', 'dark'] as const) {
  test(`${variant} ${mode}: a label above its control reads on a Quasar palette colour`, async ({ page }) => {
    await page.goto('/#forms')
    await applyTheme(page, mode, variant)
    const low = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 1
      const context = canvas.getContext('2d', { willReadFrequently: true })!
      const luminance = (...colors: string[]) => {
        for (const color of colors) { context.fillStyle = color; context.fillRect(0, 0, 1, 1) }
        const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4))
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const bad: string[] = []
      for (const surface of ['white', 'black', 'red', 'grey-1', 'grey-6', 'grey-9', 'blue-10', 'yellow', 'light-green-7']) for (const style of ['outlined', 'filled', 'standout']) for (const state of ['', 'q-field--error q-field--highlighted']) {
        const box = document.createElement('div')
        box.className = `bg-${surface}`
        box.innerHTML = `<label class="q-field q-field--${style} q-field--labeled q-field--float qds-field--label-top ${state}"><div class="q-field__inner"><div class="q-field__control"><div class="q-field__control-container"><div class="q-field__native">Value</div><div class="q-field__label" style="transition: none">Label</div></div></div></div></label>`
        document.body.append(box)
        const back = getComputedStyle(box).backgroundColor
        const [a, b] = [luminance(back), luminance(back, getComputedStyle(box.querySelector('.q-field__label')!).color)].sort((x, y) => x - y)
        if ((b + 0.05) / (a + 0.05) < 4.45) bad.push(`${surface} ${style} ${state} ${((b + 0.05) / (a + 0.05)).toFixed(2)}`)
        box.remove()
      }
      return bad
    })
    expect(low).toEqual([])
  })
}

for (const variant of ['default', 'win', 'one', 'term', 'shadcn'] as const) {
  test(`${variant}: a surface with its own fill gives a field its usual ink back`, async ({ page }) => {
    await page.goto('/#forms')
    await applyTheme(page, 'dark', variant)
    const inks = await page.evaluate(() => {
      const ink = (outer: string, inner: string) => {
        const box = document.createElement('div')
        box.className = outer
        box.innerHTML = `<div class="${inner}"><label class="q-field q-field--filled q-field--labeled q-field--float qds-field--label-top"><div class="q-field__inner"><div class="q-field__control"><div class="q-field__control-container"><div class="q-field__label" style="transition: none">Label</div></div></div></div></label></div>`
        document.body.append(box)
        const color = getComputedStyle(box.querySelector('.q-field__label')!).color
        box.remove()
        return color
      }
      const surfaces = ['q-card', 'q-toolbar', 'q-header', 'qds-surface', 'qds-surface-muted', 'qds-glass', 'q-carousel']
      return ['bg-primary', 'bg-red', 'bg-white'].flatMap((outer) => surfaces.map((inner) => [`${outer} ${inner}`, ink(outer, inner) === ink('', inner)]).concat([[`${outer} own`, ink(outer, 'app-bg-hero') === ink(outer, '')]]))
    })
    expect(inks.filter(([, same]) => !same)).toEqual([])
  })
}

for (const variant of ['default', 'one', 'term', 'zen', 'glass', 'shadcn'] as const) {
  test(`${variant}: a themed root with a palette background gives its labels that ink`, async ({ page }) => {
    await page.goto('/#forms')
    await applyTheme(page, 'light', variant)
    const colors = await page.evaluate(() => ['outlined', 'filled'].map((style) => {
      const root = document.createElement('div')
      root.className = `${[...document.body.classList].filter((name) => name.startsWith('qds-')).join(' ')} bg-blue-10`
      root.innerHTML = `<label class="q-field q-field--${style} q-field--labeled q-field--float"><div class="q-field__inner"><div class="q-field__control"><div class="q-field__control-container"><div class="q-field__label" style="transition: none">Label</div></div></div></div></label>`
      document.body.append(root)
      const color = getComputedStyle(root.querySelector('.q-field__label')!).color
      root.remove()
      const canvas = document.createElement('canvas').getContext('2d')!
      canvas.fillStyle = color
      canvas.fillRect(0, 0, 1, 1)
      return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3).join()
    }))
    expect(colors).toEqual(['255,255,255', '255,255,255'])
  })
}

test('default: a field in a floating header reads on the bar, not on the header colour', async ({ page }) => {
  await page.goto('/#forms')
  await applyTheme(page, 'light', 'default')
  const inks = await page.evaluate(() => {
    const source = document.querySelector('[data-test="qds-forms-variant-standard-default"]')!
    const field = (source.matches('.q-field') ? source : source.querySelector('.q-field')!).cloneNode(true) as HTMLElement
    const ink = (surface: string, bar: string) => {
      const header = document.createElement('div')
      header.className = surface
      header.innerHTML = `<div class="${bar}"></div>`
      header.firstElementChild!.append(field)
      document.body.append(header)
      const color = getComputedStyle(field.querySelector('.q-field__native')!).color
      header.remove()
      return color
    }
    return { page: ink('', ''), bar: ink('q-header bg-primary text-white', 'q-toolbar'), role: ink('bg-primary text-white', '') }
  })
  expect(inks.bar).toBe(inks.page)
  expect(inks.role).not.toBe(inks.page)
})

for (const variant of ['default', 'win', 'one', 'shadcn'] as const) {
  test(`${variant}: a ghost field with its own fill keeps the page ink on a role colour`, async ({ page }) => {
    await page.goto('/#forms')
    await applyTheme(page, 'light', variant)
    const [onPage, onRole] = await page.evaluate(() => ['', 'bg-primary text-white'].map((surface) => {
      const source = document.querySelector('[data-test="qds-forms-variant-standard-default"]')!
      const field = (source.matches('.q-field') ? source : source.querySelector('.q-field')!).cloneNode(true) as HTMLElement
      field.classList.replace('q-field--standard', 'q-field--borderless')
      field.classList.add('qds-field--ghost', 'q-field--focused', 'q-field--highlighted')
      const box = document.createElement('div')
      box.className = surface
      box.append(field)
      document.body.append(box)
      const color = getComputedStyle(field.querySelector('.q-field__native')!).color
      box.remove()
      return color
    }))
    expect(onRole).toBe(onPage)
  })
}

test('an explicit border position wins on a role surface, and its strip matches a role fill', async ({ page }) => {
  await page.goto('/#forms')
  await applyTheme(page, 'light', 'default')
  await setBody(page, 'qds-fields--label-border')
  const strip = await page.locator(VALUE).evaluate((field) => {
    field.querySelector('.q-field__control')!.classList.add('bg-primary')
    const probe = document.createElement('div')
    probe.style.background = 'var(--qds-color-primary)'
    field.append(probe)
    const fill = getComputedStyle(probe).backgroundColor
    probe.remove()
    field.parentElement!.classList.add('bg-primary')
    return { fill, label: getComputedStyle(field.querySelector('.q-field__label')!).backgroundImage }
  })
  expect(strip.label).toContain(strip.fill)
  expect(Math.abs((await read(page, VALUE)).fromTop)).toBeLessThanOrEqual(1.5)
})

test('an icon does not indent an outlined label on a role surface', async ({ page }) => {
  await page.goto('/#forms')
  await applyTheme(page, 'light', 'default')
  await page.locator(ICON).evaluate((field) => field.parentElement!.classList.add('bg-primary'))
  const label = await read(page, ICON)
  expect.soft(label.gap).toBeGreaterThanOrEqual(0)
  expect.soft(Math.abs(label.start)).toBeLessThanOrEqual(1)
})

test('right to left: labels start at the right edge', async ({ page }) => {
  await page.goto('/#forms')
  await applyTheme(page, 'light', 'default')
  await page.evaluate(() => { document.body.dir = document.body.style.direction = 'rtl' })
  const fromRight = async () => {
    await waitForThemePaint(page)
    return page.locator(VALUE).evaluate((field) => {
      const edge = (part: string) => field.querySelector(part)!.getBoundingClientRect().right
      return edge('.q-field__control') - edge('.q-field__label')
    })
  }
  const border = await fromRight()
  expect.soft(border, 'border: near the right corner').toBeGreaterThan(0)
  expect.soft(border, 'border: near the right corner').toBeLessThanOrEqual(24)
  await setBody(page, 'qds-fields--label-top')
  expect.soft(Math.abs(await fromRight()), 'top: at the right edge').toBeLessThanOrEqual(1)
})

test('forced colours: a label across the border hides the stroke behind it', async ({ page }) => {
  await page.goto('/#forms')
  await applyTheme(page, 'light', 'default')
  await page.emulateMedia({ forcedColors: 'active' })
  await waitForThemePaint(page)
  const paint = await page.locator(`${VALUE} .q-field__label`).evaluate((label) => {
    const probe = document.createElement('div')
    probe.style.background = 'Canvas'
    document.body.append(probe)
    const canvas = getComputedStyle(probe).backgroundColor
    probe.remove()
    return { canvas, label: getComputedStyle(label).backgroundColor }
  })
  expect(paint.label).toBe(paint.canvas)
})

test('reduced motion: a label moves without a transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#forms')
  await applyTheme(page, 'light', 'default')
  const durations = await page.locator(`${EMPTY} .q-field__label`).evaluate(label => getComputedStyle(label).transitionDuration.split(',').map(parseFloat))
  expect(Math.max(...durations)).toBeLessThanOrEqual(0.01)
})

// color-mix() serialises as color(srgb ...).
const channels = (color: string) => color.match(/[\d.]+/g)!.slice(0, 3).map(value => Math.round(Number(value) * (color.startsWith('color(') ? 255 : 1)))

for (const variant of ['default', 'one', 'term', 'zen', 'glass'] as const) {
  test(`${variant}: the nearest surface places an outlined label`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/#forms')
    await applyTheme(page, 'light', variant)
    const cases: Record<string, { surfaces: string[], fill?: string, above: boolean }> = {
      page: { surfaces: [], above: false },
      role: { surfaces: ['bg-primary'], above: true },
      'role-in-role': { surfaces: ['bg-dark', 'bg-primary'], above: true },
      'role-card-in-role': { surfaces: ['bg-dark', 'q-card bg-primary'], above: true },
      'transparent-in-role': { surfaces: ['bg-primary', 'bg-transparent'], above: true },
      'role-in-card-in-role': { surfaces: ['bg-dark', 'q-card', 'bg-primary'], above: true },
      'card-in-role': { surfaces: ['bg-primary', 'q-card'], above: false },
      'white-in-role': { surfaces: ['bg-primary', 'bg-white'], above: false },
      'soft-banner': { surfaces: ['q-banner bg-positive'], above: false },
      'white-fill-in-role': { surfaces: ['bg-primary'], fill: 'bg-white', above: true },
      'own-fill': { surfaces: [], fill: 'bg-primary', above: true },
    }
    const measured = await page.evaluate((cases) => {
      const host = document.createElement('div')
      host.id = 'label-surfaces'
      host.style.cssText = 'position: absolute; inset: 0 auto auto 0; z-index: 9999; width: 640px; background: var(--qds-bg-canvas)'
      document.body.append(host)
      const source = document.querySelector('[data-test="qds-forms-kbd"] .q-field')!
      const action = document.querySelector('.q-page .q-btn, main .q-btn')!
      const result: Record<string, { clear: number, start: number, inset: number, button: number, color: string }> = {}
      for (const [id, { surfaces, fill }] of Object.entries(cases)) {
        let parent: Element = host
        for (const names of surfaces) {
          const surface = document.createElement('div')
          surface.className = names
          parent.append(surface)
          parent = surface
        }
        const group = document.createElement('div')
        group.className = 'qds-field-group'
        const field = source.cloneNode(true) as HTMLElement
        field.classList.add('q-field--float', 'q-field--focused')
        if (fill) field.querySelector('.q-field__control')!.classList.add(fill)
        const button = action.cloneNode(true) as HTMLElement
        button.classList.add('bg-primary')
        group.append(field, button)
        parent.append(group)
        const label = field.querySelector<HTMLElement>('.q-field__label')!
        label.style.transition = 'none'
        const [l, c, box, b] = [label, field.querySelector('.q-field__control')!, field.querySelector('.q-field__control-container')!, button].map(e => e.getBoundingClientRect())
        result[id] = { clear: c.top - l.bottom, start: l.left - c.left, inset: box.left - c.left, button: Math.abs(b.top - c.top) + Math.abs(b.bottom - c.bottom), color: getComputedStyle(label).color }
      }
      return result
    }, cases)
    for (const [id, { above }] of Object.entries(cases)) {
      const { clear, start, inset, button } = measured[id]
      if (above) {
        expect.soft(clear, `${id}: above the control`).toBeGreaterThanOrEqual(0)
        expect.soft(Math.abs(start), `${id}: at the control edge`).toBeLessThanOrEqual(1)
      } else {
        expect.soft(clear, `${id}: across the edge`).toBeLessThan(0)
        expect.soft(Math.abs(start - inset), `${id}: over the value, after the icon`).toBeLessThanOrEqual(5)
      }
      expect.soft(button, `${id}: button on the control`).toBeLessThanOrEqual(2)
    }
    if (variant !== 'glass') expect.soft(channels(measured['card-in-role'].color), 'a card keeps the page label colour').toEqual(channels(measured.page.color))
  })
}
