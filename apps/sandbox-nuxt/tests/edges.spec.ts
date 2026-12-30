// Edges of the controls that Nuxt UI draws with the default border (WCAG 2.2 SC 1.4.11): 3:1 or more on
// ink and zen, whose dividers are pale, and no change for dividers, cards, tables and the other variants.
// Zen tells some of them by relief instead: they have a depth at rest, and their 3:1 edge in increased contrast.
import { INK_COLORS } from '@osmova/design-system'
import { type Locator, type Page, expect, test } from '@playwright/test'
import { ODS } from '../playwright.config'
import { SCHEMES, VARIANTS, evidence, installHelpers, seed, settle } from './support'

const CONTROLS = {
  'file upload': '#edge-file [data-slot=base]',
  'file upload, button': '#edge-file-button [data-slot=base]',
  'listbox with a filter': '#edge-listbox > [data-slot=root]',
  'listbox': '#edge-listbox-plain > [data-slot=root]',
  'chat prompt': '#edge-prompt > [data-slot=root]',
  'chat prompt, subtle': '#edge-prompt-subtle > [data-slot=root]',
  'checkbox card, hidden indicator': '#edge-checkbox > [data-slot=root]',
  'checkbox table, hidden indicator': '#edge-checkbox-group [data-slot=item]',
  'radio card, hidden indicator': '#edge-radio [data-slot=item]',
  'radio table, hidden indicator': '#edge-radio-table [data-slot=item]',
}
// [selector, side of its border, or its ring]
const QUIET = {
  'card': ['#edge-card > [data-slot=root]', 'ring'],
  'card header': ['#edge-card [data-slot=header]', 'bottom'],
  'separator': ['#edge-separator [data-slot=border]', 'top'],
  'table row': ['#edge-table [data-slot=tbody] tr:first-child', 'bottom'],
  'listbox filter': ['#edge-listbox [data-slot=input]', 'bottom'],
  'listbox group': ['#edge-listbox [data-slot=group]', 'bottom'],
  'separator in a chat prompt': ['#edge-prompt [data-slot=header] [data-slot=border]', 'top'],
  'file in a file upload': ['#edge-file [data-slot=file]', 'top'],
  'checkbox card, visible indicator': ['#edge-checkbox-visible > [data-slot=root]', 'top'],
  'radio card, visible indicator': ['#edge-radio-visible [data-slot=item]', 'top'],
} as const
// A card whose indicator shows keeps a pale edge, except in ink, where every control is drawn.
const CHOICES = ['checkbox card, visible indicator', 'radio card, visible indicator']
const RELIEF = ['listbox with a filter', 'listbox', 'checkbox card, hidden indicator', 'radio card, hidden indicator']
const STATES = {
  'file upload, highlighted': ['#edge-file-highlight [data-slot=base]', 'var(--ui-primary)'],
  'file upload, invalid': ['#edge-file-invalid [data-slot=base]', 'var(--ui-error)'],
  'listbox, highlighted': ['#edge-listbox-highlight > [data-slot=root]', 'var(--ui-primary)'],
  'listbox, invalid': ['#edge-listbox-invalid [data-slot=root]:has(> [role=listbox])', 'var(--ui-error)'],
  'checkbox card, checked': ['#edge-checkbox-checked > [data-slot=root]', 'color-mix(in oklab, var(--ui-primary) 50%, transparent)'],
} as const

const PALETTES = VARIANTS.flatMap((variant) => variant === 'ink'
  ? INK_COLORS.map((inkColor) => ({ label: `ink/${inkColor}`, record: { variant, inkColor } }))
  : [{ label: variant as string, record: { variant } }])

async function open(page: Page, record: object, mode: string) {
  await seed(page, ODS, { ...record, mode })
  await page.goto('/edges', { waitUntil: 'networkidle' })
  await installHelpers(page)
  await page.locator('#edge-file input[type=file]').setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('a') })
  await expect(page.locator('#edge-file [data-slot=file]')).toHaveCount(1)
  await page.mouse.move(0, 0)
  await settle(page)
}

/** The colour of each part's 1px edge (a border side, or the only visible ring), and its contrast on the ODS surfaces. */
const edges = (page: Page, parts: Array<readonly [string, string, string?]>) => page.evaluate((list) => {
  const { ods } = window as any
  return Object.fromEntries(list.map(([name, selector, side]) => {
    const el = document.querySelector(selector)
    if (!el) throw new Error(`${name}: ${selector} missing`)
    const cs = getComputedStyle(el)
    const from = side ?? (parseFloat(cs.borderTopWidth) ? 'top' : 'ring')
    let colour: string
    // The ink skin draws the frame as an image: its own colour is the edge.
    const drawn = /fill='%23([0-9a-f]{6})'/.exec(cs.borderImageSource)
    if (from === 'ring' && drawn) {
      if (!(parseFloat(cs.borderImageWidth) > 0) || cs.borderTopStyle === 'none') throw new Error(`${name}: the frame has no width (${cs.borderImageWidth}, ${cs.borderTopStyle})`)
      colour = ods.resolve(`#${drawn[1]}`)
    } else if (from === 'ring') {
      const rings = (cs.boxShadow.match(/(?:rgba?|color|oklab|oklch|lab|lch)\([^)]*\)[^,]*/g) ?? []).filter((l) => /\b0px 0px 0px 1px( inset)?$/.test(l.trim()))
      // The faint line of a well is its shade, not its edge.
      if (rings.length > 1) rings.splice(0, rings.length, ...rings.filter((l) => ods.rgba(l.match(/^[a-z]+\([^)]*\)/)![0])[3] > 64))
      if (rings.length !== 1) throw new Error(`${name}: ${rings.length} rings in ${cs.boxShadow}`)
      colour = rings[0].match(/^[a-z]+\([^)]*\)/)![0]
    } else {
      if (!(parseFloat(cs.getPropertyValue(`border-${from}-width`)) > 0)) throw new Error(`${name}: no ${from} border`)
      colour = cs.getPropertyValue(`border-${from}-color`)
    }
    return [name, { colour, ratios: [0, 1, 2, 3].map((n) => ods.contrast(colour, `var(--ods-surface-${n})`) as number) }]
  }))
}, parts)
/** A shadow with a blur, in or out, that paints something. */
const depth = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => (getComputedStyle(el).boxShadow.match(/(?:rgba?|color)\([^)]*\)[^,]*/g) ?? [])
  .some((l) => (window as any).ods.rgba(l.match(/^[a-z]+\([^)]*\)/)![0])[3] > 0 && /px \d+px ([1-9]\d*)px/.test(l)))
/** Drawn frames that paint nothing of their colour in the middle of their left edge. */
async function unpainted(page: Page, parts: Array<readonly [string, string, string?]>) {
  const bad: string[] = []
  for (const [name, selector] of parts) {
    const part = page.locator(selector).first()
    const colour = await part.evaluate((el) => /fill='%23([0-9a-f]{6})'/.exec(getComputedStyle(el).borderImageSource)?.[1])
    if (!colour) continue
    await part.scrollIntoViewIfNeeded()
    const box = (await part.boundingBox())!
    const png = (await page.screenshot({ clip: { x: Math.floor(box.x) - 1, y: Math.round(box.y + box.height / 2) - 2, width: 6, height: 4 } })).toString('base64')
    const near = await page.evaluate(async ([src, hex]) => {
      const image = await createImageBitmap(new Blob([Uint8Array.from(atob(src), (c) => c.charCodeAt(0))], { type: 'image/png' }))
      const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d')!
      ctx.drawImage(image, 0, 0)
      const { data } = ctx.getImageData(0, 0, image.width, image.height)
      const want = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
      return Math.min(...Array.from({ length: data.length / 4 }, (_, i) => Math.max(...want.map((v, c) => Math.abs(v - data[i * 4 + c])))))
    }, [png, colour] as const)
    if (near > 64) bad.push(`${name}: #${colour} missing by ${near}`)
  }
  return bad
}
const named = (parts: Record<string, readonly [string, string] | string>) => Object.entries(parts).map(([name, p]) => (typeof p === 'string' ? [name, p] : [name, ...p]) as [string, string, string?])
const same = (page: Page, colour: string, expr: string) => page.evaluate(([a, b]) => (window as any).ods.same(a, (window as any).ods.resolve(b)) as boolean, [colour, expr])

for (const { label, record } of PALETTES) {
  const strong = ['ink', 'zen'].includes(record.variant)
  for (const scheme of SCHEMES) {
    test(`${label} ${scheme}: ${strong ? 'control edges reach 3:1, dividers and cards stay light' : 'every edge keeps the default border'}`, async ({ page }) => {
      await open(page, record, scheme)
      const zen = record.variant === 'zen'
      const controls = await edges(page, named(CONTROLS).filter(([name]) => !zen || !RELIEF.includes(name)))
      const quiet = await edges(page, named(QUIET))
      if (zen) for (const name of RELIEF) expect.soft(await depth(page, CONTROLS[name as keyof typeof CONTROLS]), `${name} has a depth`).toBe(true)
      for (const [name, { colour, ratios }] of Object.entries(controls)) {
        if (strong) for (const [n, ratio] of ratios.entries()) expect.soft(ratio, `${name} on --ods-surface-${n}`).toBeGreaterThanOrEqual(3)
        else expect.soft(await same(page, colour, 'var(--ods-border)'), `${name}: ${colour}`).toBe(true)
      }
      for (const [name, { colour, ratios }] of Object.entries(quiet)) {
        if (record.variant === 'ink' && CHOICES.includes(name)) {
          expect.soft(Math.min(...ratios), name).toBeGreaterThanOrEqual(3)
          continue
        }
        // The `shadcn` skin draws no line under a card's header.
        if (record.variant === 'shadcn' && name === 'card header') continue
        let expected = 'var(--ods-border)'
        // A sheet marked by its shadow.
        if ((zen || record.variant === 'ink') && name === 'card') expected = 'transparent'
        if (zen && CHOICES.includes(name)) expected = 'transparent'
        if (zen && name === 'card header') expected = 'var(--ods-stroke-subtle)'
        if (zen && name.startsWith('separator')) expected = 'var(--ods-separator-color)'
        expect.soft(await same(page, colour, expected), `${name}: ${colour}`).toBe(true)
        if (strong) expect.soft(Math.max(...ratios), name).toBeLessThan(3)
      }
      const states = await edges(page, Object.entries(STATES).map(([name, [selector]]) => [name, selector] as const))
      // The chosen card of zen keeps the edge of 3:1.
      for (const [name, [, own]] of Object.entries(STATES)) for (const expr of [zen && name === 'checkbox card, checked' ? 'var(--ods-stroke-strong)' : own]) expect.soft(await same(page, states[name].colour, expr), `${name}: ${states[name].colour}`).toBe(true)
      if (record.variant === 'ink') expect.soft(await unpainted(page, [...named(CONTROLS), ...named(QUIET), ...Object.entries(STATES).map(([name, [selector]]) => [name, selector] as const)])).toEqual([])
      expect.soft(await page.locator('#edge-prompt-soft > [data-slot=root]').evaluate((el) => (window as any).ods.rgba(getComputedStyle(el).getPropertyValue('--tw-ring-color') || 'transparent')[3]), 'a soft prompt has no ring').toBe(0)
      expect.soft(await page.locator('#edge-file-disabled [data-slot=base]').evaluate((el) => getComputedStyle(el).opacity), 'a disabled file upload is dimmed').toBe('0.75')

      const card = page.locator(CONTROLS['checkbox card, hidden indicator'])
      const rest = await card.evaluate((el) => getComputedStyle(el).backgroundColor)
      await card.hover()
      await settle(page)
      expect.soft(await card.evaluate((el) => getComputedStyle(el).backgroundColor), 'the hover wash shows').not.toBe(rest)
      const hover = (await edges(page, [['hover', CONTROLS['checkbox card, hidden indicator']]])).hover
      if (zen) expect.soft(await depth(page, CONTROLS['checkbox card, hidden indicator']), 'the card keeps a depth on hover').toBe(true)
      else if (strong) expect.soft(Math.min(...hover.ratios), 'card edge on hover').toBeGreaterThanOrEqual(3)
      else expect.soft(await same(page, hover.colour, 'var(--ods-field-border)'), `card edge on hover: ${hover.colour}`).toBe(true)

      if (record.variant === 'ink') for (const name of CHOICES as Array<keyof typeof QUIET>) {
        const [selector, side] = QUIET[name]
        await page.locator(selector).first().hover()
        await settle(page)
        expect.soft(Math.min(...(await edges(page, [[name, selector, side]]))[name].ratios), `${name} on hover`).toBeGreaterThanOrEqual(3)
      }

      await page.mouse.move(0, 0)
      await page.keyboard.press('Shift')
      for (const [name, inner] of [['file upload', ''], ['listbox', '[role=option]'], ['chat prompt', 'textarea']] as const) {
        const target = page.locator(CONTROLS[name])
        await (inner ? target.locator(inner).first() : target).focus()
        await settle(page)
        const focused = (await edges(page, [[name, CONTROLS[name]]]).catch(() => null))?.[name]
        const expected = name === 'file upload' ? 'var(--ui-primary)' : 'var(--ods-stroke-focus)'
        expect.soft(focused && await same(page, focused.colour, expected), `${name}, focused: ${focused?.colour}`).toBe(true)
      }
      if (zen) {
        await page.locator('body').click({ position: { x: 1, y: 1 } })
        await page.emulateMedia({ colorScheme: scheme, contrast: 'more' })
        await settle(page)
        for (const [name, { ratios }] of Object.entries(await edges(page, named(CONTROLS)))) expect.soft(Math.min(...ratios), `${name}, increased contrast`).toBeGreaterThanOrEqual(3)
      }
      evidence(`edges/${label.replaceAll('/', '-')}-${scheme}.json`, JSON.stringify({ controls, quiet, hover }, null, 2))
    })
  }
}

for (const variant of ['ink', 'zen'] as const) {
  test(`${variant}, forced colours: a listbox and a chat prompt draw an outline, until focus draws its own`, async ({ page }) => {
    await open(page, { variant }, 'light')
    await page.emulateMedia({ colorScheme: 'light', forcedColors: 'active' })
    expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true)
    const outline = (selector: string) => page.locator(selector).first().evaluate((el) => {
      const cs = getComputedStyle(el)
      return cs.outlineStyle === 'none' ? null : { style: cs.outlineStyle, width: parseFloat(cs.outlineWidth), offset: parseFloat(cs.outlineOffset) }
    })
    const edge = { style: 'solid', width: 1, offset: -1 }
    for (const name of ['listbox with a filter', 'listbox', 'chat prompt', 'chat prompt, subtle'] as const) expect.soft(await outline(CONTROLS[name]), name).toEqual(edge)
    for (const selector of ['#edge-prompt-soft > [data-slot=root]', '#edge-card > [data-slot=root]', '#edge-separator > [data-slot=root]']) expect.soft(await outline(selector), selector).toBeNull()
    for (const name of ['file upload', 'checkbox card, hidden indicator', 'radio card, hidden indicator'] as const) {
      expect.soft(await page.locator(CONTROLS[name]).first().evaluate((el) => parseFloat(getComputedStyle(el).borderTopWidth)), `${name}: a real border`).toBeGreaterThanOrEqual(1)
    }
    await page.keyboard.press('Shift')
    await page.locator('#edge-prompt button').last().focus()
    expect.soft(await outline(CONTROLS['chat prompt']), 'chat prompt, one of its buttons focused').toEqual(edge)
    for (const [name, inner] of [['chat prompt', 'textarea'], ['listbox', '[role=option]']] as const) {
      await page.locator(CONTROLS[name]).locator(inner).first().focus()
      await settle(page)
      expect.soft((await outline(CONTROLS[name]))?.width, `${name}, focused`).toBeGreaterThan(1)
    }
  })
}

for (const variant of ['default', 'shadcn'] as const) {
  test(`${variant} skin, forced colours: buttons, cards, alerts, badges and popups draw a border, and the select chevron shows`, async ({ page }) => {
    await seed(page, ODS, { variant, mode: 'light' })
    await page.goto('/tier1', { waitUntil: 'networkidle' })
    await settle(page)
    const border = (selector: string) => page.locator(selector).first().evaluate((el) => parseFloat(getComputedStyle(el).borderTopWidth))
    const parts = ['#t1-button', '#t1-button-outline', '#t1-button-soft', '#t1-button-neutral-outline', '#t1-card', '#t1-badge', '#t1-badge-soft', '#t1-badge-neutral', '#t1-alert', '#t1-alert-error']
    for (const selector of ['#t1-card', '#t1-badge', '#t1-alert']) expect.soft(await border(selector), `${selector}, author colours`).toBe(0)
    await page.emulateMedia({ colorScheme: 'light', forcedColors: 'active' })
    for (const selector of parts) expect.soft(await border(selector), selector).toBe(1)
    const [glyph, canvas] = await page.locator('#t1-select [data-slot=trailingIcon]').evaluate((el) => [el, document.body].map((e) => getComputedStyle(e).backgroundColor))
    expect.soft(glyph, 'select chevron').not.toBe(canvas)
    await page.locator('#t1-menu-trigger').click()
    expect.soft(await border('[role=menu]'), 'menu').toBe(1)
    await page.keyboard.press('Escape')
    await page.locator('#t1-dialog-trigger').click()
    expect.soft(await border('[role=dialog]'), 'dialog').toBe(1)
  })
}

for (const variant of ['default', 'shadcn'] as const) {
  test(`${variant} skin: icon-only buttons are square at every size, pagination arrows included, and a select icon shows in forced colours`, async ({ page }) => {
    await open(page, { variant }, 'light')
    const heights = { xs: 'control-size-xs', sm: 'button-size-sm', md: 'button-size-md', lg: 'button-size-lg', xl: 'control-size-xl' }
    const parts = Object.entries(heights).map(([size, token]) => [`[data-square=${size}]`, token])
      .concat(['first', 'prev', 'next', 'last'].map((slot) => [`#edge-pagination [data-slot=${slot}]`, 'button-size-md']))
    for (const [selector, token] of parts) {
      const box = (await page.locator(selector).boundingBox())!
      const side = Math.round(await page.evaluate((expr) => (window as any).ods.length(expr), `var(--ods-${token})`))
      expect.soft([box.width, box.height].map(Math.round), selector).toEqual([side, side])
    }
    await page.emulateMedia({ colorScheme: 'light', forcedColors: 'active' })
    const [glyph, canvas] = await page.locator('#edge-select-icon [data-slot=leadingIcon]').evaluate((el) => [el, document.body].map((e) => getComputedStyle(e).backgroundColor))
    expect.soft(glyph, 'select leading icon').not.toBe(canvas)
  })
}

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
      if (!(parseFloat(css.getPropertyValue(`border-${side}-width`)) > 0)) lost.push(`${row.dataset.stateColor} ${name}: no edge`)
      else seen(name, flat(css.getPropertyValue(`border-${side}-color`)), canvas)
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
  for (const name of ['link', 'ghost', 'textarea', 'collapsible']) {
    const input = page.locator(`[data-wrapped=${name}]`).locator('input, textarea')
    await input.scrollIntoViewIfNeeded()
    await page.mouse.click(...await input.evaluate((el) => { const r = el.getBoundingClientRect(); return [r.right - parseFloat(getComputedStyle(el).paddingRight) - 1, r.y + r.height / 2] as const }))
    if (!await input.evaluate((el) => el === document.activeElement)) bad.push(name)
  }
  return bad
}

const resized = (page: Page) => page.evaluate(() => ['field', 'alone'].map((name) => document.querySelector(`[data-resized=${name}]`)!.getBoundingClientRect().height))

const opened = (page: Page) => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity))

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

for (const variant of ['default', 'shadcn'] as const) {
  for (const scheme of SCHEMES) {
    test(`${variant} skin ${scheme}, forced colours: checks, switches, progress, sliders and tabs show their state in every color`, async ({ page }) => {
      await open(page, { variant }, scheme)
      await page.emulateMedia({ colorScheme: scheme, forcedColors: 'active' })
      await settle(page)
      expect(await lostStates(page)).toEqual([])
    })
    test(`${variant} skin ${scheme}, forced colours: tracks keep their full thickness and an edge at every size`, async ({ page }) => {
      await open(page, { variant }, scheme)
      await page.emulateMedia({ colorScheme: scheme, forcedColors: 'active' })
      await settle(page)
      const { bad, checked } = await thinTracks(page)
      expect(checked).toBe(24)
      expect(bad).toEqual([])
    })
    test(`${variant} skin ${scheme}, forced colours: the chosen card, the current page and the highlighted menu item are marked`, async ({ page }) => {
      await open(page, { variant }, scheme)
      await page.emulateMedia({ colorScheme: scheme, forcedColors: 'active' })
      await settle(page)
      expect(await wrongMarks(page)).toEqual([])
    })
    test(`${variant} skin ${scheme}, forced colours: tab, avatar and card icons and a custom progress colour show`, async ({ page }) => {
      await open(page, { variant }, scheme)
      await page.emulateMedia({ colorScheme: scheme, forcedColors: 'active' })
      await settle(page)
      expect(await unseen(page)).toEqual([])
    })
    test(`${variant} skin ${scheme}, forced colours: fields, checks and select triggers have an edge, and disabled, invalid and focused ones another`, async ({ page }) => {
      await open(page, { variant }, scheme)
      await page.emulateMedia({ colorScheme: scheme, forcedColors: 'active' })
      await settle(page)
      expect(await sameEdges(page)).toEqual([])
    })
    test(`${variant} skin ${scheme}, forced colours: the active item, an open submenu trigger and the highlighted and selected options are marked`, async ({ page }) => {
      await open(page, { variant }, scheme)
      await page.emulateMedia({ colorScheme: scheme, forcedColors: 'active' })
      await settle(page)
      expect(await wrongItems(page)).toEqual([])
    })
    test(`${variant} skin ${scheme}, forced colours: a field draws one edge, and its glyphs and those of a context menu show`, async ({ page }) => {
      await open(page, { variant }, scheme)
      await page.emulateMedia({ colorScheme: scheme, forcedColors: 'active' })
      await settle(page)
      expect(await doubleEdges(page)).toEqual({ inner: [], fields: [] })
      expect(await unseenGlyphs(page)).toEqual([])
    })
  }
  test(`${variant} skin: the pill tab thumb covers its tab, horizontal and vertical`, async ({ page }) => {
    await open(page, { variant }, 'light')
    expect(await thumbOffsets(page)).toEqual([[0, 0], [0, 0]])
  })
  test(`${variant} skin: buttons inside a narrow field leave its text to the pointer, at every size`, async ({ page }) => {
    await open(page, { variant }, 'light')
    const { bad, checked } = await wrongClicks(page)
    expect(checked).toEqual([10, 20])
    expect(bad).toEqual([])
  })
  test(`${variant} skin: a wrapped button inside a field leaves the last editable pixel to the text`, async ({ page }) => {
    await open(page, { variant }, 'light')
    expect(await stolenClicks(page)).toEqual([])
  })
  test(`${variant} skin: a popup opened inside a field without a portal keeps the skin's button sizes`, async ({ page }) => {
    await open(page, { variant }, 'light')
    expect(await wrongInlineSizes(page)).toEqual([])
  })
}

for (const variant of ['win', 'default', 'shadcn'] as const) {
  test(`${variant}, skins merged: a height class resizes a button, inside a field or not`, async ({ page }) => {
    await open(page, { variant }, 'light')
    expect(await resized(page)).toEqual([24, 24])
  })
}

for (const { label, record } of PALETTES.filter((p) => ['ink', 'zen'].includes(p.record.variant))) {
  for (const scheme of SCHEMES) {
    test(`${label} ${scheme}: a slider shows its whole track by a fine 3:1 line, also at 0%`, async ({ page }) => {
      await open(page, record, scheme)
      const bad: string[] = []
      for (const [name, at] of [['zero', 0.5], ['horizontal', 0.85], ['vertical', 0.15]] as const) {
        const track = page.locator(`[data-rail=${name}] [data-slot=track]`)
        await track.scrollIntoViewIfNeeded()
        const box = (await track.boundingBox())!
        const upright = name === 'vertical'
        const row = await pixels(page, upright
          ? { x: Math.round(box.x), y: Math.round(box.y + box.height * at), width: Math.round(box.width), height: 1 }
          : { x: Math.round(box.x + box.width * at), y: Math.round(box.y), width: 1, height: Math.round(box.height) })
        if (row[0] < 3 || row.at(-1)! < 3 || !row.slice(2, -2).every((c) => c < 3)) bad.push(`${name}: ${row}`)
      }
      expect(bad).toEqual([])
    })
  }
}
