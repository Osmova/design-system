// The zen skin on the same app: app.config.ts merges it and main.css imports its variables.
import { join } from 'node:path'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { collect, installHelpers, seed, settle } from './support'

const SCHEMES = ['light', 'dark'] as const
const ROLES = ['primary', 'secondary', 'success', 'info', 'warning', 'error']

async function open(page: Page, scheme: 'light' | 'dark', media: Parameters<Page['emulateMedia']>[0] = {}) {
  await page.setViewportSize({ width: 1200, height: 1100 })
  await seed(page, { mode: scheme }, scheme)
  await page.emulateMedia({ colorScheme: scheme, ...media })
  await page.goto('/skin', { waitUntil: 'networkidle' })
  // Prerendered controls exist before WebKit has attached their Vue handlers.
  await page.waitForFunction(() => typeof (window as any).skin?.variant === 'function')
  await expect(page.locator('html')).toHaveAttribute('data-ods-scheme', scheme)
  await settle(page)
  await installHelpers(page)
}

/** Chooses the variant once the page is mounted: before, `window.skin` is the element of that id. */
async function choose(page: Page, variant: 'zen' | 'ink') {
  await page.waitForFunction(() => typeof (window as any).skin?.variant === 'function')
  await page.evaluate((v) => (window as any).skin.variant(v), variant)
}

/** WCAG contrast of an element's text (its opacity included) on everything painted under it, colours composited. */
const textContrast = (locator: Locator, pseudo?: string) => locator.evaluate((el, pseudo) => {
  const { rgba } = (window as any).ods
  const over = (top: number[], under: number[], alpha = 1) => [0, 1, 2].map((i) => top[i] * (top[3] / 255) * alpha + under[i] * (1 - (top[3] / 255) * alpha)).concat(255)
  const chain: Element[] = []
  for (let e: Element | null = el; e; e = e.parentElement) chain.unshift(e)
  let bg = [255, 255, 255, 255]
  let opacity = 1
  for (const e of chain) {
    const css = getComputedStyle(e)
    opacity *= Number(css.opacity)
    bg = over(rgba(css.backgroundColor), bg)
  }
  const fg = over(rgba(getComputedStyle(el, pseudo).color), bg, opacity)
  const lum = (c: number[]) => {
    const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a)
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100
}, pseudo)

/** Popups fade in with keyframes, which settle() ignores. */
const opened = (page: Page) => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity))

const style = (locator: Locator, prop: string) => locator.evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), prop)
/** Shadow layers that paint something. */
const layers = async (locator: Locator) => ((await style(locator, 'box-shadow')).match(/(?:rgba?|color)\([^)]*\)[^,]*/g) ?? [])
  .map((l) => l.trim()).filter((l) => !/^rgba\([^)]*, 0\)/.test(l) && !/ 0px 0px 0px 0px/.test(l))

/** Colours of the opaque 1px lines a shadow draws inside an edge; a well also has a faint, translucent one. */
const lines = async (locator: Locator) => (await layers(locator)).filter((l) => /\b1px inset$/.test(l)).map((l) => l.match(/^[a-z]+\([^)]*\)/)![0]).filter((c) => !/^rgba|\/ /.test(c))

/** State marks that forced colours hide: fills and glyphs under 3:1 on what they sit on, thumbs and tabs without an edge. */
const lostStates = (page: Page) => page.evaluate(() => {
  const { ods } = window as any
  const canvas = getComputedStyle(document.body).backgroundColor
  // The system highlight can be translucent.
  const flat = (color: string) => {
    const [top, under] = [ods.rgba(color), ods.rgba(canvas)]
    return `rgb(${[0, 1, 2].map((i) => Math.round(top[i] * top[3] / 255 + under[i] * (1 - top[3] / 255))).join(', ')})`
  }
  const bg = (el: Element, pseudo?: string) => flat(getComputedStyle(el, pseudo).backgroundColor)
  const lost: string[] = []
  for (const row of document.querySelectorAll<HTMLElement>('[data-state-color]')) {
    const part = (selector: string) => {
      const el = row.querySelector(selector)
      if (!el) throw new Error(`${row.dataset.stateColor}: ${selector} missing`)
      return el
    }
    const seen = (name: string, top: string, under: string) => { if (ods.contrast(top, under) < 3) lost.push(`${row.dataset.stateColor} ${name}: ${top} on ${under}`) }
    const check = part('[role=checkbox] [data-slot=indicator]')
    const radio = part('[role=radio][data-state=checked] [data-slot=indicator]')
    seen('checkbox', bg(check), canvas)
    seen('check mark', bg(part('[role=checkbox] [data-slot=icon]')), bg(check))
    seen('radio', bg(radio), canvas)
    seen('radio dot', bg(radio, '::after'), bg(radio))
    seen('switch, on', bg(part('[role=switch][data-state=checked]')), canvas)
    for (const state of ['checked', 'unchecked']) seen(`switch thumb, ${state}`, bg(part(`[role=switch][data-state=${state}] [data-slot=thumb]`)), bg(part(`[role=switch][data-state=${state}]`)))
    seen('progress', bg(part('[role=progressbar] [data-slot=indicator]')), canvas)
    seen('slider', bg(part('[data-slot=range]')), canvas)
    const link = part('[data-tabs=link] [data-slot=indicator]')
    seen('link tab', bg(link), canvas)
    if (link.clientHeight <= parseFloat(getComputedStyle(link.parentElement!).borderBottomWidth)) lost.push(`${row.dataset.stateColor} link tab: no thicker than the list border`)
    for (const [name, selector, side] of [['slider thumb', '[role=slider]', 'top'], ['pill tab', '[data-tabs=pill] [data-slot=indicator]', 'bottom']]) {
      const css = getComputedStyle(part(selector))
      if (parseFloat(css.getPropertyValue(`border-${side}-width`)) > 0) seen(name, flat(css.getPropertyValue(`border-${side}-color`)), canvas)
      else lost.push(`${row.dataset.stateColor} ${name}: no edge`)
    }
  }
  return lost
})

/** Contrast with the page of each pixel of a clip one pixel wide, from its top or left end. */
async function pixels(page: Page, clip: { x: number, y: number, width: number, height: number }) {
  const png = (await page.screenshot({ clip })).toString('base64')
  return page.evaluate(async (src) => {
    const image = new Image()
    image.src = `data:image/png;base64,${src}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(image, 0, 0)
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const { ods } = window as any
    const ground = getComputedStyle(document.body).backgroundColor
    return Array.from({ length: data.length / 4 }, (_, i) => ods.contrast(`rgb(${[...data.slice(i * 4, i * 4 + 3)].join(', ')})`, ground) as number)
  }, png)
}

// Nuxt UI's track thickness, in px.
const THICKNESS: Record<string, Record<string, number>> = { progress: { '2xs': 1, 'xs': 2, 'sm': 4, 'md': 8, 'lg': 12, 'xl': 16, '2xl': 20 }, slider: { xs: 6, sm: 7, md: 8, lg: 9, xl: 10 } }

/** Tracks whose filled part is not painted over their whole thickness, or whose empty part has no edge on a side. */
async function thinTracks(page: Page) {
  const bad: string[] = []
  const bars = await page.locator('[data-bar]').all()
  for (const bar of bars) {
    const name = (await bar.getAttribute('data-bar'))!
    const [part, orientation, step] = name.split(' ')
    const vertical = orientation === 'vertical'
    const track = bar.locator('[role=progressbar], [data-slot=track]')
    await track.scrollIntoViewIfNeeded()
    const box = (await track.boundingBox())!
    const size = THICKNESS[part][step]
    if ((vertical ? box.width : box.height) !== size) bad.push(`${name}: ${box.width} x ${box.height}`)
    const across = (at: number) => pixels(page, vertical
      ? { x: Math.round(box.x) - 1, y: Math.round(box.y + box.height * at), width: size + 2, height: 1 }
      : { x: Math.round(box.x + box.width * at), y: Math.round(box.y) - 1, width: 1, height: size + 2 })
    const ends = [await across(0.15), await across(0.85)]
    const [full, empty] = name.startsWith('slider vertical') ? ends.reverse() : ends
    const inner = (row: number[]) => row.slice(1, -1)
    if (!inner(full).every((c) => c >= 3)) bad.push(`${name}: fill ${full}`)
    if (!inner(empty).every((c) => c < 1.5) || empty[0] < 3 || empty.at(-1)! < 3) bad.push(`${name}: track ${empty}`)
  }
  return { bad, checked: bars.length }
}

/** Whether a part draws a mark 1 to 6px inside its top or bottom edge, at mid-width. */
async function marked(page: Page, locator: Locator, side: 'top' | 'bottom') {
  await locator.scrollIntoViewIfNeeded()
  const box = (await locator.boundingBox())!
  const y = side === 'top' ? Math.round(box.y) + 1 : Math.round(box.y + box.height) - 6
  return (await pixels(page, { x: Math.round(box.x + box.width / 2), y, width: 1, height: 5 })).some((c) => c >= 3)
}

/** Choices whose mark does not match their state in forced colours. */
async function wrongMarks(page: Page) {
  const out: Array<[string, boolean]> = []
  const add = async (name: string, locator: Locator, side: 'top' | 'bottom' = 'bottom') => { out.push([name, await marked(page, locator, side)]) }
  for (const state of ['off', 'on']) await add(`checkbox card ${state}`, page.locator(`[data-choice=${state}] > [data-slot=root]`))
  for (const id of ['checkbox-table', 'radio-card', 'radio-table']) for (const [i, state] of ['off', 'on'].entries()) await add(`${id} ${state}`, page.locator(`#f-${id} [data-slot=item]`).nth(i))
  for (const [i, state] of ['off', 'on'].entries()) await add(`page ${state}`, page.locator('#f-pagination [data-slot=item]').nth(i))
  await page.locator('#f-menu').click()
  const item = (name: string) => page.getByRole('menuitem', { name })
  await item('Two').hover()
  await expect(item('Two')).toHaveAttribute('data-highlighted', '')
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity))
  await add('menu item off', item('One'), 'top')
  await add('menu item on', item('Two'), 'top')
  await page.keyboard.press('Escape')
  expect(out).toHaveLength(12)
  return out.filter(([name, mark]) => mark !== name.endsWith(' on')).map(([name]) => name)
}

/** Edges in forced colours, as [outline width, style, colour, opacity], per field and state. */
const fieldEdges = (page: Page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll<HTMLElement>('[data-field]')].map((group) => [group.dataset.field!,
  Object.fromEntries(['input', 'textarea', '[role=combobox]', '[role=checkbox]', '[role=radio]'].map((selector) => {
    const el = group.querySelector(`${selector}[data-slot]`)!
    const css = getComputedStyle(el)
    return [selector, css.outlineStyle === 'none' ? 'none' : `${css.outlineWidth} ${css.outlineStyle} ${css.outlineColor}`]
  }))])))

/** Fields without an edge, or whose disabled, invalid or focused edge is the one at rest. */
async function sameEdges(page: Page) {
  const bad: string[] = []
  const edges = await fieldEdges(page)
  await page.keyboard.press('Shift')
  for (const [selector, rest] of Object.entries(edges.rest)) {
    if (!rest.startsWith('1px solid')) bad.push(`${selector}: ${rest}`)
    for (const state of ['disabled', 'invalid']) if (['none', rest].includes(edges[state][selector])) bad.push(`${selector}, ${state}: ${edges[state][selector]}`)
    await page.locator(`[data-field=rest] ${selector}[data-slot]`).focus()
    await settle(page)
    const focused = (await fieldEdges(page)).rest[selector]
    if (['none', rest, edges.invalid[selector]].includes(focused)) bad.push(`${selector}, focused: ${focused}`)
  }
  return bad
}

/** Items of open menus and listboxes whose mark does not match their state. */
async function wrongItems(page: Page) {
  const bad: string[] = []
  const still = () => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity))
  const framed = async (name: string, item: Locator, expected: boolean) => {
    await still()
    if (await marked(page, item, 'top') !== expected) bad.push(`${name}: frame ${!expected}`)
  }
  const bar = (item: Locator) => item.evaluate((el) => { const css = getComputedStyle(el, '::after'); return css.content !== 'none' && css.backgroundColor !== getComputedStyle(document.body).backgroundColor && parseFloat(css.width) >= 3 })
  const checked = async (name: string, item: Locator) => {
    if (await item.locator('.iconify').evaluate((el) => getComputedStyle(el).backgroundColor === getComputedStyle(document.body).backgroundColor)) bad.push(`${name}: check mark unseen`)
  }
  await page.locator('#f-submenu').click()
  const menu = (name: string) => page.getByRole('menuitem', { name })
  if (!await bar(menu('Active'))) bad.push('active item: no bar')
  if (await bar(menu('Plain'))) bad.push('plain item: bar')
  await menu('More').hover()
  await menu('Inside').hover()
  await expect(menu('Inside')).toHaveAttribute('data-highlighted', '')
  await expect(menu('More')).toHaveAttribute('data-state', 'open')
  await framed('open submenu trigger', menu('More'), true)
  await framed('its neighbour', menu('Last'), false)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  for (const id of ['f-listbox', 'f-select']) {
    if (id === 'f-select') await page.locator('#f-select').click()
    const list = id === 'f-select' ? page.locator('[data-reka-popper-content-wrapper] [role=option]') : page.locator('#f-listbox [role=option]')
    await list.nth(1).hover()
    await expect(list.nth(1)).toHaveAttribute('data-highlighted', '')
    await framed(`${id} highlighted option`, list.nth(1), true)
    await framed(`${id} option`, list.nth(0), false)
    await checked(`${id} selected option`, list.nth(2))
  }
  return bad
}

/** Icons, and a progress with a CSS colour, painted in the page colour. */
const unseen = (page: Page) => page.evaluate(() => {
  const { ods } = window as any
  const ground = getComputedStyle(document.body).backgroundColor
  const parts = ['#f-progress [data-slot=indicator]', '#f-tabs [data-state=active] .iconify', '#f-tabs [data-state=inactive] .iconify',
    '#f-avatar.iconify', '#f-avatar-primary.iconify', '[data-choice] .iconify', '#f-radio-card .iconify']
  return parts.filter((selector) => {
    const el = document.querySelector(selector)
    if (!el) throw new Error(`${selector} missing`)
    return ods.contrast(`rgb(${ods.rgba(getComputedStyle(el).backgroundColor).slice(0, 3).join(', ')})`, ground) < 3
  })
})

/** Buttons inside a field that take a click meant for its text, or miss their own. */
async function wrongClicks(page: Page) {
  const bad: string[] = []
  const at = (locator: Locator) => locator.evaluate((el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] as const })
  await page.locator('#in-field').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const numbers = await page.locator('[data-number]').all()
  for (const number of numbers) {
    const name = await number.getAttribute('data-number')
    const input = number.locator('input')
    for (const [part, value] of [['base', '3'], ['increment', '4'], ['decrement', '3']]) {
      await page.mouse.click(...await at(part === 'base' ? input : number.locator(`[data-slot=${part}] button`)))
      await page.waitForTimeout(50)
      if (await input.inputValue() !== value) bad.push(`number ${name}, ${part}: ${await input.inputValue()}`)
      if (part === 'base' && !await input.evaluate((el) => el === document.activeElement)) bad.push(`number ${name}: not focused`)
    }
  }
  const fields = await page.locator('[data-in-field]').all()
  for (const field of fields) {
    const name = await field.getAttribute('data-in-field')
    const box = field.locator('[data-slot=base], button[role=combobox], button[aria-haspopup]').first()
    const [x, y] = await box.evaluate((el) => { const r = el.getBoundingClientRect(); return [r.right - parseFloat(getComputedStyle(el).paddingRight) - 1, r.y + r.height / 2] as const })
    const hit = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('[data-slot=trailing]'), [x, y])
    if (hit) bad.push(`${name}: the button covers the end of the text`)
  }
  return { bad, checked: [numbers.length, fields.length] }
}

/** Field and context menu glyphs painted in the page colour. */
async function unseenGlyphs(page: Page) {
  await page.locator('#g-context').click({ button: 'right' })
  await expect(page.getByRole('menu')).toBeVisible()
  const bad: string[] = []
  for (const [name, icon] of Object.entries({
    'select menu chevron': page.locator('#g-select-menu [data-slot=trailingIcon]'),
    'input menu chevron': page.locator('#g-input-menu [data-slot=trailingIcon]'),
    'input menu tag delete': page.locator('#g-input-menu-tags [data-slot=tagsItemDeleteIcon]'),
    'input tags delete': page.locator('#g-input-tags [data-slot=itemDeleteIcon]'),
    'context menu check': page.getByRole('menuitemcheckbox').locator('.iconify'),
    'context menu arrow': page.getByRole('menuitem', { name: 'More' }).locator('.iconify'),
  })) {
    const ratio = await icon.evaluate((el) => { const { ods } = window as any; return ods.contrast(getComputedStyle(el).backgroundColor, getComputedStyle(document.body).backgroundColor) as number })
    if (!(ratio >= 3)) bad.push(`${name}: ${ratio}`)
  }
  return bad
}

/** Parts of a field that draw a second edge inside its own, and fields without one. */
const doubleEdges = (page: Page) => page.evaluate(() => {
  const outline = (selector: string) => { const el = document.querySelector(selector); if (!el) throw new Error(`${selector} missing`); return getComputedStyle(el).outlineStyle }
  return {
    inner: ['#g-input-menu [data-slot=trailing]', '#g-input-menu-tags [data-slot=trailing]', '#g-input-menu-tags [data-slot=tagsInput]', '#g-input-tags input[data-slot=input]'].filter((s) => outline(s) !== 'none'),
    fields: ['#g-select-menu', '#g-input-menu [data-slot=base]', '#g-input-menu-tags [data-slot=root], #g-input-menu-tags [data-slot=base]', '#g-input-tags [data-slot=root]'].filter((s) => outline(s) !== 'solid'),
  }
})

/** Fields whose last editable pixel focuses the button in their trailing slot instead. */
async function stolenClicks(page: Page) {
  const bad: string[] = []
  for (const name of ['link', 'ghost', 'textarea']) {
    const input = page.locator(`[data-wrapped=${name}]`).locator('input, textarea')
    await input.scrollIntoViewIfNeeded()
    await page.mouse.click(...await input.evaluate((el) => { const r = el.getBoundingClientRect(); return [r.right - parseFloat(getComputedStyle(el).paddingRight) - 1, r.y + r.height / 2] as const }))
    if (!await input.evaluate((el) => el === document.activeElement)) bad.push(name)
  }
  return bad
}

const resized = (page: Page) => page.evaluate(() => ['field', 'alone'].map((name) => document.querySelector(`[data-resized=${name}]`)!.getBoundingClientRect().height))

/** Buttons in popups opened inside a field without a portal: the skin's size, except in a field of the popup. */
async function wrongInlineSizes(page: Page) {
  const bad: string[] = []
  for (const name of ['popover', 'menu', 'select', 'select menu', 'modal', 'tooltip']) {
    await page.locator(`[data-open-popup="${name}"]`).evaluate((el) => (el as HTMLElement).click())
    const inside = page.locator('[data-inside]:visible')
    await expect(inside, name).toHaveCount(1)
    await opened(page)
    const [size, apply, icon, nested, covered] = await inside.evaluate((el) => {
      const box = (e: Element) => [(e as HTMLElement).offsetWidth, (e as HTMLElement).offsetHeight]
      const [apply, icon] = el.querySelectorAll(':scope > button')
      const [input, inner] = [el.querySelector('input')!, el.querySelector(':scope input ~ * button')!]
      const reserved = parseFloat(getComputedStyle(input).paddingRight)
      return [box(document.querySelector('[data-inline-size]')!)[1], box(apply!)[1], box(icon!), box(inner), box(inner)[0]! + 4 > reserved] as const
    })
    if (apply !== size) bad.push(`${name}: ${apply}px, not ${size}px`)
    if (icon.some((side) => side !== size)) bad.push(`${name}, icon: ${icon.join(' x ')}`)
    if (nested[1]! >= size! || covered) bad.push(`${name}, button of a nested field: ${nested.join(' x ')}`)
  }
  return bad
}

/** Pill thumb minus its active tab, on both edges across the list. */
const thumbOffsets = (page: Page) => page.evaluate(() => [['[data-state-color=primary] [data-tabs=pill]', 'top', 'bottom'], ['[data-tabs=vertical]', 'left', 'right']].map(([root, ...sides]) => {
  const [thumb, tab] = ['[data-slot=indicator]', '[role=tab][data-state=active]'].map((s) => document.querySelector(`${root} ${s}`)!.getBoundingClientRect() as any)
  return sides.map((side) => Math.round((thumb[side] - tab[side]) * 100) / 100)
}))

for (const [pointer, touch] of [['mouse', false], ['touch', true]] as const) {
  for (const variant of ['zen', 'ink'] as const) {
    test(`${variant} skin, ${pointer}: a one-row text area is as high as the button of its size, with its text and icons in the middle`, async ({ browser }) => {
      const page = await browser.newPage({ ...(touch && { hasTouch: true, isMobile: true }), viewport: { width: 1200, height: 1100 } })
      await page.goto('/skin', { waitUntil: 'networkidle' })
      await choose(page, variant)
      await expect(page.locator('html')).toHaveAttribute('data-ods-variant', variant)
      await settle(page)
      const rows = await page.locator('[data-row]').evaluateAll((all) => all.map((row) => {
        const box = (el: Element) => { const { top, height } = el.getBoundingClientRect(); return { top, height: Math.round(height * 10) / 10 } }
        const area = (name: string) => {
          const el = row.querySelector<HTMLTextAreaElement>(`textarea[data-rows=${name}]`)!, css = getComputedStyle(el), at = box(el)
          const icons = [...el.parentElement!.querySelectorAll('.iconify')].map((i) => { const r = i.getBoundingClientRect(); return Math.round((r.top + r.height / 2 - at.top) * 10) / 10 })
          return { height: at.height, rows: el.rows, top: parseFloat(css.paddingTop), bottom: parseFloat(css.paddingBottom), line: parseFloat(css.lineHeight), icons }
        }
        return { size: (row as HTMLElement).dataset.row, button: box(row.querySelector('button')!).height, one: area('one'), grown: area('grown'), three: area('three') }
      }))
      expect(rows).toHaveLength(5)
      const plain = { xs: 4, sm: 6, md: 6, lg: 8, xl: 8 } as Record<string, number>
      for (const { size, button, one, grown, three } of rows) {
        expect.soft(one.height, `${size} one row against the button`).toBeCloseTo(button, 0)
        expect.soft(one.top, `${size} text in the middle`).toBeCloseTo(one.bottom, 1)
        expect.soft(one.icons.length, `${size} icons`).toBe(2)
        for (const y of one.icons) expect.soft(Math.abs(y - button / 2), `${size} icon in the middle`).toBeLessThanOrEqual(1)
        // It grows by whole lines from the same first line.
        expect.soft(grown.rows, `${size} grown`).toBe(2)
        expect.soft(grown.top, `${size} first line stays in place`).toBeCloseTo(one.top, 1)
        expect.soft(grown.height, `${size} two rows`).toBeCloseTo(button + grown.line, 0)
        // A field of several rows from the start keeps Nuxt UI's own padding.
        expect.soft(three.top, `${size} three rows`).toBe(plain[size!])
        expect.soft(three.height, `${size} three rows`).toBeCloseTo(3 * three.line + 2 * plain[size!], 0)
      }
      await page.close()
    })
  }
}

for (const variant of ['zen', 'ink'] as const) {
  for (const pointer of ['mouse', 'touch'] as const) {
    test(`${variant} skin, ${pointer}: a field on one line is as high as the button of its size`, async ({ browser }) => {
      const page = await browser.newPage(pointer === 'touch' ? { hasTouch: true, isMobile: true } : {})
      await open(page, 'light', { reducedMotion: 'reduce' })
      await choose(page, variant)
      await settle(page)
      const buttons = await page.locator('[data-row]').evaluateAll((rows) => Object.fromEntries(rows.map((row) => [(row as HTMLElement).dataset.row, Math.round(row.querySelector('button')!.getBoundingClientRect().height * 10) / 10])))
      // The first nine of each row: input (outline, soft), text area (plain, autoresize), select, select menu, input menu, number, tags.
      const fields = await page.locator('[data-line]').evaluateAll((rows) => rows.map((row) => [(row as HTMLElement).dataset.line!, [...row.children].slice(0, 9).map((el) => Math.round(el.getBoundingClientRect().height * 10) / 10)] as const))
      expect(fields.map(([size]) => size)).toEqual(['xs', 'sm', 'md', 'lg', 'xl'])
      for (const [size, heights] of fields) expect.soft(heights, `${size}: fields and button`).toEqual(Array(9).fill(buttons[size]))
      const sizes = pointer === 'touch' ? { xs: 24, sm: 40, md: 48, lg: 56, xl: 56 } : { xs: 24, sm: 32, md: 40, lg: 48, xl: 56 }
      expect(buttons, 'the button is the reference').toEqual(sizes)
      await page.close()
    })
  }
}

for (const variant of ['zen', 'ink'] as const) {
  for (const pointer of ['mouse', 'touch'] as const) {
    test(`${variant} skin, ${pointer}: words stay whole and level: tag fields, chosen values, close buttons, menu rows`, async ({ browser }) => {
      const page = await browser.newPage(pointer === 'touch' ? { hasTouch: true, isMobile: true } : {})
      await open(page, 'light', { reducedMotion: 'reduce' })
      await choose(page, variant)
      await settle(page)
      const middle = (root: Locator, part?: string) => root.evaluate((el, part) => {
        const target = part ? el.querySelector(part)! : el
        const range = document.createRange()
        range.selectNodeContents(target)
        const { top, height } = part?.includes('button') || !part ? target.getBoundingClientRect() : range.getBoundingClientRect()
        return top + height / 2
      }, part)

      // A field of tags is a field like the others, empty or with one row of tags.
      for (const size of ['sm', 'md', 'lg']) {
        const looks = await page.locator(`[data-fit=${size}]`).evaluate((row) => {
          const look = (box: Element, frame: Element) => {
            const css = getComputedStyle(box)
            return { height: Math.round(frame.getBoundingClientRect().height), fill: css.backgroundColor, radius: css.borderRadius, shadow: css.boxShadow.split(/, (?=\S+\()/).filter((l) => !/^rgba\(0, 0, 0, 0\)/.test(l)), line: getComputedStyle(frame, '::after').content }
          }
          const input = row.querySelector('[data-slot=root]')!
          return [look(input.querySelector('input')!, input), ...[...row.querySelectorAll('[data-slot=root]:has(> [data-slot=input])')].map((el) => look(el, el))]
        })
        expect(looks).toHaveLength(3)
        for (const look of looks.slice(1)) expect.soft(look, `${size} tags beside a field`).toEqual(looks[0])
      }

      // Two tags on one line keep the height of a field and sit in its middle, with the input beside them; a second line of tags makes it grow.
      for (const row of await page.locator('[data-tags]').all()) {
        const size = await row.getAttribute('data-tags')
        const [field, ...tagged] = await row.evaluate((el) => [...el.children].map((root) => {
          const box = root.getBoundingClientRect()
          const parts = [...root.querySelectorAll('[data-slot=tagsItem], [data-slot=item], input:not([aria-hidden=true])')].map((part) => part.getBoundingClientRect())
          return { height: Math.round(box.height), lines: new Set(parts.map((part) => Math.round(part.top + part.height / 2))).size, above: Math.min(...parts.map((part) => part.top)) - box.top, below: box.bottom - Math.max(...parts.map((part) => part.bottom)) }
        }))
        expect(tagged).toHaveLength(4)
        for (const [i, { height, lines, above, below }] of tagged.entries()) {
          if (i < 2) expect.soft([lines, height], `${size} tags ${i}: one line`).toEqual([1, field!.height])
          else expect.soft([lines, height > field!.height], `${size} tags ${i}: two lines`).toEqual([2, true])
          expect.soft(Math.abs(above - below), `${size} tags ${i}: centred`).toBeLessThanOrEqual(1)
        }
      }

      // One line of text sits in the middle of its field: 1px of difference at most between the room above and below it.
      const lines = await page.locator('[data-line]').evaluateAll((rows) => rows.flatMap((row) => [...row.children].flatMap((field) => {
        const name = `${row.getAttribute('data-line')} ${field.outerHTML.match(/data-slot="[^"]+"|id="[^"]+"/)?.[0]} ${[...row.children].indexOf(field)}`
        const frame = field.matches('[data-slot=root]') && !getComputedStyle(field).boxShadow.includes('inset') ? field.querySelector('[data-slot=base]') ?? field : field
        const outer = frame.getBoundingClientRect()
        const boxes = [...field.querySelectorAll('input:not([type=hidden], [aria-hidden=true], [tabindex="-1"]), textarea, [data-slot=segment], [data-slot=value]')].concat(field.matches('input, textarea') ? [field] : [])
        return boxes.filter((el) => el.getBoundingClientRect().height > 1).map((el) => {
          const css = getComputedStyle(el)
          const box = el.getBoundingClientRect()
          // A pin has one frame for each figure.
          const around = el.matches('[data-slot=base]') ? box : outer
          const above = box.top - around.top + parseFloat(css.borderTopWidth) + parseFloat(css.paddingTop)
          // The browser centres the line of an input between its paddings; a text area starts it at the top.
          const below = el.matches('textarea') ? around.height - above - parseFloat(css.lineHeight) : around.bottom - box.bottom + parseFloat(css.borderBottomWidth) + parseFloat(css.paddingBottom)
          return { name, above, below }
        })
      })))
      expect(new Set(lines.map((l) => l.name)).size, 'every field is measured').toBe(5 * 12)
      for (const { name, above, below } of lines) expect.soft(Math.abs(above - below), `${name}: ${above} above, ${below} below`).toBeLessThanOrEqual(1)

      // A text face with tall letters, as the one of ink: nothing that is cut at its line may be higher than its box.
      if (variant === 'ink') {
        await page.evaluate(async () => {
          const face = [...document.styleSheets].flatMap((s) => [...s.cssRules]).find((r): r is CSSFontFaceRule => r instanceof CSSFontFaceRule && /latin-wght-normal/.test(r.cssText))!
          const url = new URL(/url\("?([^")]+)/.exec(face.style.getPropertyValue('src'))![1], [...document.styleSheets].find((s) => [...s.cssRules].includes(face))!.href ?? location.href)
          const tall = new FontFace('Tall', `url(${url})`, { ascentOverride: '118%', descentOverride: '31%' })
          document.fonts.add(await tall.load())
          document.body.style.fontFamily = 'Tall'
        })
        const cut = () => page.locator('[data-fit] :is([data-slot=value], [data-slot=placeholder], [data-slot=label])').evaluateAll((all) => all.filter((el) => el.scrollHeight > el.clientHeight).map((el) => `${el.closest('[data-fit]')!.getAttribute('data-fit')} ${el.getAttribute('data-slot')}`))
        const heights = () => page.locator('[data-fit] > *').evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height))
        expect(await cut(), 'cut words').toEqual([])
        const before = await heights()
        await page.addStyleTag({ content: '[data-fit] * { --_ods-nx-text-bleed: 0px }' })
        expect(await heights(), 'the room for the letters takes none in the row').toEqual(before)
        // Safari does not know the metrics of the test face: nothing is cut there.
        if (test.info().project.name !== 'webkit') expect((await cut()).length, 'the check sees cut words').toBeGreaterThan(0)
      }

      const alert = page.locator('#s-line-alert')
      expect.soft(Math.abs(await middle(alert, '[data-slot=title]') - await middle(alert, 'button')), 'alert').toBeLessThanOrEqual(1)
      expect.soft((await alert.boundingBox())!.height, 'a one-line alert').toBeCloseTo(52, 0)
      for (const part of ['modal', 'slideover', 'toast']) {
        const opener = page.locator(`#s-line-${part}`)
        await opener.focus()
        await page.keyboard.press('Enter')
        const pane = part === 'toast' ? page.locator('[data-slot=viewport] > [data-swipe-direction]') : page.locator('[role=dialog]')
        await expect(pane).toBeVisible()
        await settle(page)
        const away = Math.abs(await middle(pane, '[data-slot=title]') - await middle(pane, 'button'))
        expect.soft(away, `${part}: close button against the title`).toBeLessThanOrEqual(1)
        if (part === 'toast') expect.soft((await pane.boundingBox())!.height, 'a one-line toast').toBeCloseTo(52, 0)
        else await page.keyboard.press('Escape')
        if (part !== 'toast') await expect(pane).toBeHidden()
      }
      for (const [opener, row, words] of [['#s-line-menu', '[role=menuitem]', '[data-slot=itemLabel]'], ['#s-line-select', '[role=listbox][data-state=open] [role=option]', '[data-slot=itemLabel]']]) {
        await page.locator(opener).focus()
        await page.keyboard.press('Enter')
        await expect(page.locator(row).first()).toBeVisible()
        await settle(page)
        for (const item of await page.locator(row).all()) expect.soft(Math.abs(await middle(item) - await middle(item, words)), `${row} words in the middle`).toBeLessThanOrEqual(1)
        await page.keyboard.press('Escape')
        await expect(page.locator(row).first()).toBeHidden()
      }
      await page.close()
    })
  }
}

for (const scheme of SCHEMES) {
  test(`zen ${scheme}: a card under the pointer is lighter than at rest, and an accented border is told from the default one`, async ({ page }) => {
    await open(page, scheme, { reducedMotion: 'reduce' })
    const light = (expr: string) => page.evaluate((c) => { const [r, g, b] = (window as any).ods.rgba((window as any).ods.resolve(c)); return 0.2126 * r + 0.7152 * g + 0.0722 * b }, expr)
    const card = page.locator('#s-card-hover')
    const rest = await style(card, 'background-color')
    await card.hover()
    await settle(page)
    const over = await style(card, 'background-color')
    expect(await light(over)).toBeGreaterThan(await light(rest))
    expect(Math.abs(await light('var(--ui-border-accented)') - await light('var(--ui-border)')), 'accented border').toBeGreaterThan(20)
  })
}

test('touch leaves no hover tint on a ghost action', async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, isMobile: true })
  await open(page, 'light')
  expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false)
  const action = page.locator('[data-button="success/ghost"]')
  const rest = await style(action, 'background-color')
  await action.tap()
  await settle(page)
  await expect.poll(() => style(action, 'background-color')).toBe(rest)
  await page.close()
})

for (const scheme of SCHEMES) {
  test(`zen skin ${scheme}: every button has distinct states with 4.5:1 text`, async ({ page }) => {
    const messages = collect(page)
    await open(page, scheme, { reducedMotion: 'reduce' })
    if (process.env.ODS_EVIDENCE) await page.screenshot({ path: join(process.env.ODS_EVIDENCE, `zen-skin-${scheme}.png`) })
    const ratios: Record<string, number[]> = {}
    const washes = new Set<string>()
    for (const button of await page.locator('[data-button]').all()) {
      const name = (await button.getAttribute('data-button'))!
      const rest = await style(button, 'background-color')
      const ink = await style(button, 'color')
      const shadow = await style(button, 'box-shadow')
      const row = [await textContrast(button)]
      await button.hover()
      await settle(page)
      const hover = await style(button, 'background-color')
      expect.soft(hover, name).not.toBe(rest)
      expect.soft(await style(button, 'box-shadow'), name).not.toBe(shadow)
      if (name.endsWith('/ghost')) washes.add(hover)
      row.push(await textContrast(button))
      await page.mouse.down()
      await settle(page)
      expect.soft(await style(button, 'background-color'), name).not.toBe(hover)
      expect.soft(await style(button, 'box-shadow'), name).toContain('inset')
      row.push(await textContrast(button))
      await page.mouse.up()
      await page.mouse.move(0, 0)
      await settle(page)
      const marks = new Set<string>()
      for (const attr of ['aria-expanded', 'aria-pressed', 'aria-selected', 'data-state', 'aria-disabled', 'disabled']) {
        await button.evaluate((el, attr) => el.setAttribute(attr, attr === 'data-state' ? 'open' : 'true'), attr)
        await settle(page)
        const paint = await style(button, 'background-color')
        if (attr.endsWith('disabled') && /\/(ghost|link)$/.test(name)) {
          expect.soft(paint, `${name} ${attr}`).toBe('rgba(0, 0, 0, 0)')
          expect.soft(await layers(button), name).toEqual([])
          expect.soft(await style(button, 'color'), name).not.toBe(ink)
        } else {
          expect.soft(paint, `${name} ${attr}`).not.toBe(rest)
        }
        if (attr === 'aria-expanded' || attr === 'aria-pressed') {
          marks.add(paint)
          // In the dark a lighter fill and a dark shadow show the state; increased contrast adds the ring.
          if (scheme === 'dark') expect.soft(await style(button, '--_ods-nx-button-mark'), name).toBe('0px')
          else if (!name.endsWith('/solid')) {
            const edge = await button.evaluate((el) => {
              const css = getComputedStyle(el)
              return (window as any).ods.contrast(css.getPropertyValue('--tw-inset-ring-color'), css.backgroundColor)
            })
            expect.soft(edge, `${name} ${attr} mark`).toBeGreaterThanOrEqual(3)
            expect.soft(await style(button, '--_ods-nx-button-mark'), name).toBe('1px')
          }
        }
        row.push(await textContrast(button))
        await button.evaluate((el, attr) => el.removeAttribute(attr), attr)
      }
      expect.soft(marks.size, `${name} open vs selected`).toBe(2)
      ratios[name] = row
    }
    expect(washes.size).toBe(7)
    console.log(`zen skin ${scheme}, rest/hover/pressed/expanded/toggled/selected/open/aria-disabled/disabled: ${JSON.stringify(ratios)}`)
    expect(Object.keys(ratios)).toHaveLength(42)
    expect(Object.entries(ratios).filter(([, row]) => Math.min(...row) < 4.5)).toEqual([])
    expect(messages).toEqual([])
  })

  test(`zen skin ${scheme}: actions and fields respond to the pointer and respect reduced motion`, async ({ page }) => {
    await open(page, scheme)
    // Raised and sunken parts change their shadow; rows and tabs take a fill, a nav link on its pseudo-element.
    const fill = (part: Locator) => part.evaluate((el) => `${getComputedStyle(el).backgroundColor} ${getComputedStyle(el, '::before').backgroundColor}`)
    for (const selector of ['[data-square=md]', '#s-input', '#s-textarea', '#s-select', '#s-check', '#s-radio [role=radio]', '#s-switch', '[data-slot=root]:has(> #s-linked)', '#s-nav [data-slot=link]', '#s-tabs [role=tab][data-state=inactive]']) {
      const part = page.locator(selector).last()
      const look = () => /s-nav|s-tabs/.test(selector) ? fill(part) : style(part, 'box-shadow')
      const rest = await look()
      await part.hover()
      await settle(page)
      expect.soft(await look(), selector).not.toBe(rest)
      await page.mouse.move(0, 0)
      await settle(page)
    }
    const duration = await style(page.locator('[data-square=md]'), 'transition-duration')
    expect(parseFloat(duration)).toBeGreaterThanOrEqual(0.12)
    expect(parseFloat(duration)).toBeLessThanOrEqual(0.18)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const selector of ['[data-button]', '#s-input', '#s-switch', '[data-slot=root]:has(> #s-linked)', '#s-tabs [role=tab]']) {
      expect.soft(await style(page.locator(selector).first(), 'transition-duration'), selector).toBe('0s')
    }
    for (const [trigger, role] of [['s-menu', 'menu'], ['s-select', 'listbox'], ['s-dialog', 'dialog'], ['s-panel', 'dialog']] as const) {
      await page.locator(`#${trigger}`).click()
      const popup = page.getByRole(role).and(page.locator('[data-state=open]'))
      await expect(popup).toBeVisible()
      expect.soft(await style(popup, 'animation-duration'), trigger).toBe('0s')
      await page.keyboard.press('Escape')
      await expect(popup).toBeHidden()
    }
  })

  test(`zen skin ${scheme}: popups keep their relief and highlight, also from the keyboard`, async ({ page }) => {
    await open(page, scheme)
    for (const [id, role] of [['s-select', 'option'], ['s-menu', 'menuitem']] as const) {
      await page.locator(`#${id}`).click()
      const first = page.getByRole(role).first()
      await first.hover()
      await expect(first).toHaveAttribute('data-highlighted', '')
      await settle(page)
      const paint = () => first.evaluate((el) => getComputedStyle(el, '::before').backgroundColor)
      const highlight = await paint()
      expect(highlight).not.toBe('rgba(0, 0, 0, 0)')
      await page.keyboard.press('ArrowDown')
      await expect(first).not.toHaveAttribute('data-highlighted', '')
      await settle(page)
      expect(await paint()).not.toBe(highlight)
      await page.keyboard.press('Escape')
    }
    await page.locator('#s-panel').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    expect((await layers(dialog)).length).toBeGreaterThan(1)
    await page.keyboard.press('Escape')
    await page.locator('#s-toast').click()
    const toast = page.locator('[data-slot=base]').filter({ has: page.getByText('Changes saved', { exact: true }) }).last()
    await expect(toast).toBeVisible()
    await opened(page)
    expect((await layers(toast)).length).toBeGreaterThan(1)
    expect(await textContrast(toast.locator('[data-slot=description]'))).toBeGreaterThanOrEqual(4.5)
  })

  test(`zen skin ${scheme}: popup items are centred, pale when disabled, and framed for the keyboard only`, async ({ page }) => {
    await open(page, scheme)
    /** How far the middle of an item's text is from the middle of the item. */
    const offset = (item: Locator) => item.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el.querySelector('[data-slot=itemLabel]')!)
      const [text, box] = [range.getBoundingClientRect(), el.getBoundingClientRect()]
      return Math.abs((text.top + text.bottom - box.top - box.bottom) / 2)
    })
    const frame = async (item: Locator) => {
      await settle(page)
      return item.evaluate((el) => {
        const css = getComputedStyle(el)
        const { rgba } = (window as any).ods
        return { painted: css.outlineStyle !== 'none' && parseFloat(css.outlineWidth) > 0 && rgba(css.outlineColor)[3] > 0, inside: parseFloat(css.outlineOffset) < 0, round: parseFloat(css.borderTopLeftRadius) > 8 }
      })
    }
    for (const [id, role] of [['s-menu', 'menuitem'], ['s-select', 'option']] as const) {
      await page.locator(`#${id}`).click()
      const all = page.getByRole(role)
      await expect(all.first()).toBeVisible()
      await opened(page)
      for (const item of await all.all()) expect.soft(await offset(item), `${id}: ${await item.textContent()}`).toBeLessThanOrEqual(1)
      await all.first().hover()
      await expect(all.first()).toHaveAttribute('data-highlighted', '')
      expect.soft((await frame(all.first())).painted, `${id}: no frame under the pointer`).toBe(false)
      await page.mouse.move(0, 0)
      await page.keyboard.press('ArrowDown')
      const next = all.and(page.locator('[data-highlighted]'))
      await expect(next).toHaveCount(1)
      expect.soft(await frame(next), `${id}: a rounded frame inside the item`).toEqual({ painted: true, inside: true, round: true })
      await page.keyboard.press('Escape')
      await expect(page.locator(`#${id}`)).toHaveAttribute('aria-expanded', 'false')
    }
    await page.locator('#s-menu').click()
    await opened(page)
    const [locked, enabled] = [page.getByRole('menuitem', { name: 'Locked' }), page.getByRole('menuitem', { name: 'Profile' })]
    expect(await textContrast(locked)).toBeLessThan(0.6 * await textContrast(enabled))
  })

  test(`zen skin ${scheme}: a linked card rises and lightens, never in the warning colour, and an open menu stands out from a card`, async ({ page }) => {
    await open(page, scheme)
    const card = page.locator('[data-slot=root]:has(> #s-linked), [data-slot=root]:has(> * > #s-linked)').last()
    const rgb = (colour: string) => page.evaluate((c) => { const { ods } = window as any; return ods.rgba(ods.resolve(c)).slice(0, 3) as number[] }, colour)
    const far = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]))
    const sum = (c: number[]) => c[0] + c[1] + c[2]
    /** The widest blur of the outset layers. */
    const blur = async (part: Locator) => Math.max(...(await layers(part)).filter((l) => !l.includes('inset')).map((l) => parseFloat(l.slice(l.indexOf(')') + 1).trim().split(' ')[2])))
    const [rest, shadow] = [await rgb(await style(card, 'background-color')), await blur(card)]
    await card.hover()
    await settle(page)
    const [hover, warning] = [await rgb(await style(card, 'background-color')), await rgb('var(--ods-surface-warning-soft)')]
    expect(sum(hover), 'lighter').toBeGreaterThan(sum(rest))
    expect(far(hover, warning), 'far from the warning colour').toBeGreaterThanOrEqual(18)
    expect(await blur(card), 'a wider shadow').toBeGreaterThan(shadow)
    await expect(card, 'it rises').toHaveCSS('translate', '0px -2px')
    await page.locator('#s-menu').click()
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    await opened(page)
    expect((await layers(menu)).filter((l) => !l.includes('inset')).length, 'its own shadow').toBeGreaterThan(1)
    expect(await blur(menu), 'higher than a card').toBeGreaterThan(shadow)
    const [pane, under] = [await rgb(await style(menu, 'background-color')), await rgb(await style(page.locator('#s-card'), 'background-color'))]
    if (scheme === 'dark') expect(sum(pane) - sum(under), 'lighter than the card').toBeGreaterThanOrEqual(18)
    else expect(sum(pane), 'no darker than the card').toBeGreaterThanOrEqual(sum(under))
  })

  test(`zen skin ${scheme}, prefers-contrast: more: open, chosen and held buttons keep a 3:1 ring`, async ({ page }) => {
    await open(page, scheme, { contrast: 'more' })
    for (const name of [...ROLES, 'neutral'].flatMap((role) => ['outline', 'subtle'].map((variant) => `${role}/${variant}`))) {
      const button = page.locator(`[data-button="${name}"]`)
      const ring = () => button.evaluate((el) => { const css = getComputedStyle(el); return (window as any).ods.contrast(css.getPropertyValue('--tw-ring-color'), css.backgroundColor) as number })
      await button.hover()
      await settle(page)
      expect.soft(await ring(), `${name}, hovered`).toBeGreaterThanOrEqual(3)
      await page.mouse.down()
      await settle(page)
      expect.soft(await ring(), `${name}, held`).toBeGreaterThanOrEqual(3)
      await page.mouse.up()
      await page.mouse.move(0, 0)
    }
    for (const name of ['neutral/outline', 'neutral/solid', 'primary/solid', 'success/soft', 'primary/ghost']) {
      const button = page.locator(`[data-button="${name}"]`)
      for (const attr of ['aria-expanded', 'aria-pressed']) {
        await button.evaluate((el, attr) => el.setAttribute(attr, 'true'), attr)
        await settle(page)
        expect.soft(parseFloat(await style(button, '--_ods-nx-button-mark')), `${name} ${attr}`).toBeGreaterThanOrEqual(1)
        expect.soft(await button.evaluate((el) => { const css = getComputedStyle(el); return (window as any).ods.contrast(css.getPropertyValue('--tw-inset-ring-color'), css.backgroundColor) as number }), `${name} ${attr}`).toBeGreaterThanOrEqual(3)
        await button.evaluate((el, attr) => el.removeAttribute(attr), attr)
      }
    }
  })

  test(`zen skin ${scheme}: the active tab goes down into the chosen colour, in a heavier text`, async ({ page }) => {
    await open(page, scheme)
    const [thumb, list] = [page.locator('#s-tabs [data-slot=indicator]'), page.locator('#s-tabs [role=tablist]')]
    const [active, idle] = ['active', 'inactive'].map((state) => page.locator(`#s-tabs [role=tab][data-state=${state}]`).first())
    expect(await style(thumb, 'background-color')).toBe(await page.evaluate(() => (window as any).ods.resolve('var(--ods-surface-focus-block)')))
    expect([await style(thumb, 'background-image'), await style(thumb, 'border-bottom-width')], 'no bar, no line').toEqual(['none', '0px'])
    const [down, up] = [await layers(thumb), await layers(list)]
    expect(down.length > 0 && down.every((l) => l.includes('inset')), 'the thumb is sunken').toBe(true)
    expect(up.length > 0 && up.every((l) => !l.includes('inset')), 'in a raised strip').toBe(true)
    expect(Number(await style(active, 'font-weight'))).toBeGreaterThan(Number(await style(idle, 'font-weight')))
    // Hover alone never looks like the choice.
    await idle.hover()
    await settle(page)
    expect(await style(idle, 'background-color')).not.toBe(await style(thumb, 'background-color'))
    expect(Number(await style(idle, 'font-weight'))).toBeLessThan(Number(await style(active, 'font-weight')))
  })

  if (scheme === 'dark') test('zen skin dark: no shadow or rim is lighter than the card', async ({ page }) => {
    await open(page, 'dark')
    /** Shadow layers lighter than the card, but for the 1px ring that draws an edge. */
    const light = (name: string) => page.evaluate((name) => {
      const { ods } = window as any
      const lum = (c: string) => { const [r, g, b, a] = ods.rgba(c); return a ? 0.2126 * r + 0.7152 * g + 0.0722 * b : 0 }
      const card = lum(ods.resolve('var(--ods-bg-card)'))
      return [...document.querySelectorAll('[data-button], [role=tablist], [role=tablist] [data-slot], [role=checkbox], [role=radio], [role=switch], #s-progress, #s-card, [data-slot=root]:has(#s-linked)')].flatMap((el) =>
        (getComputedStyle(el).boxShadow.match(/[a-z]+\([^)]*\)[^,]*/g) ?? []).map((l) => l.trim())
          .filter((l) => !/ 0px 0px 0px [01]px( inset)?$/.test(l) && lum(l.slice(0, l.indexOf(')') + 1)) > card)
          .map((l) => `${name} ${(el as HTMLElement).dataset.button ?? el.id ?? el.getAttribute('data-slot')}: ${l}`))
    }, name)
    expect(await light('rest')).toEqual([])
    for (const button of ['primary/solid', 'neutral/solid', 'neutral/outline', 'success/soft']) {
      const key = page.locator(`[data-button="${button}"]`)
      for (const [name, value] of [['aria-pressed', 'true'], ['aria-expanded', 'true']] as const) {
        await key.evaluate((el, [name, value]) => el.setAttribute(name, value), [name, value] as const)
        await settle(page)
        expect(await light(name)).toEqual([])
        await key.evaluate((el, name) => el.removeAttribute(name), name)
      }
    }
  })

  test(`zen skin ${scheme}: text of the other parts reaches 4.5:1`, async ({ page }) => {
    await open(page, scheme)
    const ratios: Record<string, number> = {}
    const add = async (name: string, locator: Locator, pseudo?: string) => { ratios[name] = await textContrast(locator.first(), pseudo) }
    for (const slot of ['label', 'description', 'help', 'error']) await add(`field ${slot}`, page.locator(`#skin [data-slot=${slot}]`))
    for (const id of ['s-input', 's-invalid', 's-textarea']) await add(`${id} placeholder`, page.locator(`#${id}`), '::placeholder')
    for (const id of ['s-readonly', 's-select', 's-badge', 's-badge-soft', 's-badge-neutral', 's-card']) await add(id, page.locator(`#${id}`))
    await add('avatar', page.locator('#s-avatar').getByText('AL'))
    for (const id of ['s-alert', 's-alert-soft']) for (const slot of ['title', 'description']) await add(`${id} ${slot}`, page.locator(`#${id} [data-slot=${slot}]`))
    await add('tab, active', page.locator('#s-tabs [role=tab][data-state=active]'))
    const idle = page.locator('#s-tabs [role=tab][data-state=inactive]').first()
    await add('tab', idle)
    await idle.hover()
    await settle(page)
    await add('tab, hovered', idle)
    await page.locator('#s-tooltip').hover()
    await expect(page.locator('[data-slot=content][data-state$=open] [data-slot=text]').first()).toBeVisible()
    await opened(page)
    await add('tooltip', page.locator('[data-slot=content][data-state$=open] [data-slot=text]'))
    await page.locator('#s-menu').click()
    await expect(page.getByRole('menuitem', { name: 'Profile' })).toBeVisible()
    await opened(page)
    if (process.env.ODS_EVIDENCE) await page.screenshot({ path: join(process.env.ODS_EVIDENCE, `zen-skin-${scheme}-menu.png`) })
    for (const name of ['Profile', 'Sign out']) {
      const item = page.getByRole('menuitem', { name })
      await add(`menu ${name}`, item)
      await item.hover()
      await settle(page)
      await add(`menu ${name}, hovered`, item)
    }
    await page.keyboard.press('Escape')
    await page.locator('#s-dialog').click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await opened(page)
    if (process.env.ODS_EVIDENCE) await page.screenshot({ path: join(process.env.ODS_EVIDENCE, `zen-skin-${scheme}-dialog.png`) })
    await add('dialog title', page.getByRole('dialog').locator('[data-slot=title]'))
    await add('dialog description', page.getByRole('dialog').locator('[data-slot=description]'))
    console.log(`zen skin ${scheme}, other text: ${JSON.stringify(ratios)}`)
    expect(Object.entries(ratios).filter(([, r]) => !(r >= 4.5))).toEqual([])
  })

  test(`zen skin ${scheme}: relief, wells and geometry follow the tokens`, async ({ page }) => {
    await open(page, scheme)
    for (const button of await page.locator('[data-button]').all()) expect.soft(await style(button, 'background-image'), 'one flat colour').toBe('none')
    for (const name of ['primary/solid', 'neutral/solid']) {
      const button = page.locator(`[data-button="${name}"]`)
      const rest = await layers(button)
      expect(rest.length, `${name} lifts`).toBeGreaterThan(1)
      await button.hover()
      await settle(page)
      const hovered = await layers(button)
      expect(hovered, `${name} rises on hover`).not.toEqual(rest)
      await page.mouse.down()
      await settle(page)
      const pressed = await layers(button)
      expect(pressed, `${name} sinks when pressed`).toHaveLength(1)
      expect(pressed[0]).toContain('inset')
      expect(await style(button, 'background-image')).toBe('none')
      expect(await style(button, 'translate')).toBe('0px 1px')
      await page.mouse.up()
      await page.mouse.move(0, 0)
    }
    expect(await layers(page.locator('[data-disabled-button=primary]')), 'a disabled button lies flat').toEqual([])
    for (const id of ['s-input', 's-check', 's-switch']) expect((await layers(page.locator(`#${id}`))).every((l) => l.includes('inset')), `${id} is a well`).toBe(true)
    const px = (expr: string) => page.evaluate((expr) => (window as any).ods.length(expr), expr)
    for (const [size, height, icon] of [['xs', 'control-size-xs', 'dense-icon-size'], ['sm', 'button-size-sm', 'dense-icon-size'], ['md', 'button-size-md', 'icon-size'], ['lg', 'button-size-lg', 'icon-size'], ['xl', 'control-size-xl', 'icon-size']]) {
      const box = (await page.locator(`[data-size=${size}]`).boundingBox())!
      expect(box.height, `height ${size}`).toBeCloseTo(await px(`var(--ods-${height})`), 0)
      const glyph = (await page.locator(`[data-size=${size}] [data-icon]`).boundingBox())!
      expect([glyph.width, glyph.height], `icon ${size}`).toEqual(Array(2).fill(await px(`var(--ods-button-${icon})`)))
    }
  })

  test(`zen skin ${scheme}: icon-only buttons are square at every size, pagination arrows included`, async ({ page }) => {
    await open(page, scheme)
    const px = (expr: string) => page.evaluate((expr) => (window as any).ods.length(expr), expr)
    for (const [size, height] of [['xs', 'control-size-xs'], ['sm', 'button-size-sm'], ['md', 'button-size-md'], ['lg', 'button-size-lg'], ['xl', 'control-size-xl']]) {
      const box = (await page.locator(`[data-square=${size}]`).boundingBox())!
      const side = await px(`var(--ods-${height})`)
      expect.soft([box.width, box.height].map(Math.round), size).toEqual([side, side].map(Math.round))
    }
    for (const arrow of ['first', 'prev', 'next', 'last']) {
      const box = (await page.locator(`#s-pagination [data-slot=${arrow}]`).boundingBox())!
      const side = await px('var(--ods-button-size-md)')
      expect.soft([box.width, box.height].map(Math.round), `pagination ${arrow}`).toEqual([side, side].map(Math.round))
    }
  })

  test(`zen skin ${scheme}: control edges reach 3:1 and keyboard focus shows a 2px outline at 3:1`, async ({ page }) => {
    await open(page, scheme)
    const against = (colour: string) => page.evaluate((c) => { const { ods } = window as any; return ods.contrast(c, ods.resolve('var(--ods-surface-0)')) as number }, colour)
    // A field at rest is a well, without a line: increased contrast and forced colours draw it (below).
    for (const id of ['s-input', 's-textarea', 's-select']) {
      const field = page.locator(`#${id}`)
      const wells = await layers(field)
      expect(wells.length > 0 && wells.every((l) => l.includes('inset')), `${id} is sunken`).toBe(true)
      expect(await style(field, 'background-color'), `${id} has its own fill`).not.toBe(await page.evaluate(() => (window as any).ods.resolve('var(--ods-bg-card)')))
    }
    for (const id of ['s-check', 's-invalid']) {
      const [ring] = await lines(page.locator(`#${id}`))
      expect(ring, `${id} has an edge`).toBeTruthy()
      expect(await against(ring!), id).toBeGreaterThanOrEqual(3)
    }
    // The edge of a ticked box is drawn on its fill, which needs the shape of the box: a square one loses it in the corners.
    expect(await style(page.locator('#s-check-on [data-slot=indicator]'), 'border-radius'), 'ticked box').toBe(await style(page.locator('#s-check-on'), 'border-radius'))
    expect(await style(page.locator('#s-radio [data-state=checked] [data-slot=indicator]').first(), 'border-radius'), 'ticked radio').toBe('50%')
    expect(await against(await style(page.locator('#s-switch'), 'border-top-color')), 'switch').toBeGreaterThanOrEqual(3)
    const seen = new Set<string>()
    await page.locator('body').press('Tab')
    for (let i = 0; i < 220; i++) {
      const at = page.locator(':focus')
      if (!await at.count()) break
      await settle(page)
      const name = await at.evaluate((el) => (el as HTMLElement).dataset.button ?? (el.getAttribute('role') === 'tab' ? 'tab' : el.id || el.tagName))
      // A linked field, a field of tags, a date and a time draw it around the whole field.
      const frame = name === 's-linked' || await at.evaluate((el) => el.matches('[data-slot=root] > input[data-slot=input], [data-slot=tagsInput], [data-slot=segment]')) ? at.locator('..') : at
      const [line, width, colour] = [await style(frame, 'outline-style'), parseFloat(await style(frame, 'outline-width')), await style(frame, 'outline-color')]
      expect.soft([line, width >= 2], `${name}: outline`).toEqual(['solid', true])
      expect.soft(await against(colour), `${name}: outline contrast`).toBeGreaterThanOrEqual(3)
      seen.add(name)
      await page.keyboard.press('Tab')
    }
    for (const name of [...[...ROLES, 'neutral'].flatMap((r) => ['solid', 'outline', 'soft', 'subtle', 'ghost', 'link'].map((v) => `${r}/${v}`)), 's-input', 's-select', 's-check', 's-switch', 'tab']) expect([...seen], name).toContain(name)
  })

  for (const [mode, media] of [['prefers-contrast: more', { contrast: 'more' }], ['forced colours', { forcedColors: 'active' }]] as const) {
    test(`zen skin ${scheme}, ${mode}: every filled or outlined control keeps an edge`, async ({ page }) => {
      await open(page, scheme, media)
      if (process.env.ODS_EVIDENCE) await page.screenshot({ path: join(process.env.ODS_EVIDENCE, `zen-skin-${scheme}-${mode.split(' ')[0].replace(/\W/g, '')}.png`) })
      expect(await style(page.locator('[data-button="primary/solid"]'), 'background-image')).toBe('none')
      const edge = async (locator: Locator) => {
        const border = parseFloat(await style(locator, 'border-top-width')) > 0 ? await style(locator, 'border-top-color') : null
        const outline = await style(locator, 'outline-style') === 'solid' ? await style(locator, 'outline-color') : null
        const [ring] = await lines(locator)
        return border ?? outline ?? ring ?? null
      }
      const missing: string[] = []
      const names = [...ROLES, 'neutral'].flatMap((c) => ['solid', 'outline', 'soft', 'subtle'].map((v) => `[data-button="${c}/${v}"]`))
      const surfaces = mode === 'forced colours' ? ['#s-card', '#s-alert', '#s-alert-soft', '#s-badge', '#s-badge-soft', '#s-badge-subtle', '#s-badge-neutral'] : []
      for (const selector of [...names, ...surfaces, '#s-input', '#s-textarea', '#s-select', '#s-check', '#s-switch']) {
        const colour = await edge(page.locator(selector))
        const ratio = colour && await page.evaluate((c) => { const { ods } = window as any; return ods.contrast(c, getComputedStyle(document.body).backgroundColor) as number }, colour)
        if (!ratio || ratio < 3) missing.push(`${selector} ${colour} ${ratio}`)
      }
      expect(missing).toEqual([])
      expect(parseFloat(await style(page.locator('#s-tabs [data-slot=indicator]'), 'border-bottom-width')), 'the active tab is marked').toBe(2)
      const fill = (selector: string) => style(page.locator(selector).first(), 'background-color')
      const page0 = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
      for (const selector of ['#s-check-on [data-slot=indicator]', '#s-radio [data-state=checked] [data-slot=indicator]', '#s-switch-on', '#s-progress [data-slot=indicator]']) expect(await fill(selector), `${selector} shows its state`).not.toBe(page0)
      expect(await fill('#s-switch [data-slot=thumb]'), 'the thumb shows on its track').not.toBe(await fill('#s-switch'))
      expect(await fill('#s-switch-on [data-slot=thumb]'), 'the thumb shows on its track').not.toBe(await fill('#s-switch-on'))
    })
  }

  test(`zen skin ${scheme}, forced colours: menu, tooltip and dialog have an edge, and icons show`, async ({ page }) => {
    await open(page, scheme, { forcedColors: 'active' })
    const canvas = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    const shot = async (name: string) => { if (process.env.ODS_EVIDENCE) await page.screenshot({ path: join(process.env.ODS_EVIDENCE, `zen-skin-${scheme}-forced-${name}.png`) }) }
    const edged = async (part: Locator, name: string) => {
      await expect(part, name).toBeVisible()
      await opened(page)
      expect(await part.evaluate((el) => { const s = getComputedStyle(el); return ['top', 'right', 'bottom', 'left'].map((side) => `${s.getPropertyValue(`border-${side}-style`)} ${s.getPropertyValue(`border-${side}-width`)}`) }), `${name}: a border on each side`).toEqual(Array(4).fill('solid 1px'))
      expect(await style(part, 'border-top-color'), `${name}: border colour`).not.toBe(canvas)
      await shot(name)
    }
    const drawn = async (icon: Locator, name: string) => {
      await expect(icon, name).toBeVisible()
      expect(await style(icon, 'mask-image'), `${name}: a masked glyph`).toContain('url(')
      expect(await style(icon, 'background-color'), `${name}: glyph colour`).not.toBe(canvas)
    }
    await drawn(page.locator('#s-select [data-slot=trailingIcon]'), 'select chevron')
    for (const id of ['s-select-icon', 's-input-icon', 's-badge-icon']) await drawn(page.locator(`#${id} [data-slot=leadingIcon], #${id} ~ * [data-slot=leadingIcon]`).first(), `${id} leading icon`)
    await drawn(page.locator('#s-alert-icon [data-slot=icon]'), 'alert icon')
    await page.locator('#s-tooltip').hover()
    await edged(page.locator('[data-slot=content][data-state$=open]').filter({ hasText: 'Tooltip text' }), 'tooltip')
    await page.locator('#s-menu').click()
    await edged(page.getByRole('menu'), 'menu')
    await drawn(page.getByRole('menuitem', { name: 'Settings' }).locator('.iconify'), 'submenu chevron')
    await page.keyboard.press('Escape')
    await page.locator('#s-dialog').click()
    await edged(page.getByRole('dialog'), 'dialog')
    await drawn(page.getByRole('dialog').locator('button .iconify').first(), 'dialog close')
  })

  test(`zen skin ${scheme}, forced colours: checks, switches, progress, sliders and tabs show their state in every color`, async ({ page }) => {
    await open(page, scheme, { forcedColors: 'active' })
    expect(await lostStates(page)).toEqual([])
  })

  test(`zen skin ${scheme}, forced colours: tracks keep their full thickness and an edge at every size`, async ({ page }) => {
    await open(page, scheme, { forcedColors: 'active' })
    const { bad, checked } = await thinTracks(page)
    expect(checked).toBe(24)
    expect(bad).toEqual([])
  })

  test(`zen skin ${scheme}, forced colours: the chosen card, the current page and the highlighted menu item are marked`, async ({ page }) => {
    await open(page, scheme, { forcedColors: 'active' })
    expect(await wrongMarks(page)).toEqual([])
  })

  test(`zen skin ${scheme}, forced colours: tab, avatar and card icons and a custom progress colour show`, async ({ page }) => {
    await open(page, scheme, { forcedColors: 'active' })
    expect(await unseen(page)).toEqual([])
  })

  test(`zen skin ${scheme}, forced colours: fields, checks and select triggers have an edge, and disabled, invalid and focused ones another`, async ({ page }) => {
    await open(page, scheme, { forcedColors: 'active' })
    expect(await sameEdges(page)).toEqual([])
  })

  test(`zen skin ${scheme}, forced colours: the active item, an open submenu trigger and the highlighted and selected options are marked`, async ({ page }) => {
    await open(page, scheme, { forcedColors: 'active' })
    expect(await wrongItems(page)).toEqual([])
  })

  test(`zen skin ${scheme}: the pill tab thumb covers its tab, horizontal and vertical`, async ({ page }) => {
    await open(page, scheme)
    expect(await thumbOffsets(page)).toEqual([[0, 0], [0, 0]])
  })

  test(`zen skin ${scheme}: buttons inside a narrow field leave its text to the pointer, at every size`, async ({ page }) => {
    await open(page, scheme)
    const { bad, checked } = await wrongClicks(page)
    expect(checked).toEqual([10, 20])
    expect(bad).toEqual([])
  })

  test(`zen skin ${scheme}, forced colours: a field draws one edge, and its glyphs and those of a context menu show`, async ({ page }) => {
    await open(page, scheme, { forcedColors: 'active' })
    expect(await doubleEdges(page)).toEqual({ inner: [], fields: [] })
    expect(await unseenGlyphs(page)).toEqual([])
  })

  test(`zen skin ${scheme}: a wrapped button inside a field leaves the last editable pixel to the text, and a height class resizes one`, async ({ page }) => {
    await open(page, scheme)
    expect(await stolenClicks(page)).toEqual([])
    expect(await resized(page)).toEqual([24, 24])
  })

  test(`zen skin ${scheme}: a popup opened inside a field without a portal keeps the skin's button sizes`, async ({ page }) => {
    await open(page, scheme)
    expect(await wrongInlineSizes(page)).toEqual([])
  })
}
