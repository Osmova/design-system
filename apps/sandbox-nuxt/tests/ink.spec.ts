// The ink skin in the three browsers (playwright.config.ts): its states are drawn, so they are read
// from the drawing (border image, mask) and from pixels, not from borders and shadows.
import { expect, test, type Locator, type Page } from '@playwright/test'
import { ODS } from '../playwright.config'
import { ROLES, SCHEMES, collect, crop, evidence, grown, installHelpers, seed, settle, snapshot } from './support'

const INKS = ['charcoal', 'black', 'navy'] as const

async function open(page: Page, scheme: 'light' | 'dark', inkColor: string = 'charcoal', media: Parameters<Page['emulateMedia']>[0] = {}) {
  await page.setViewportSize({ width: 1360, height: 1000 })
  await seed(page, ODS, { variant: 'ink', mode: scheme, inkColor }, scheme)
  await page.emulateMedia({ colorScheme: scheme, ...media })
  await page.goto('/ink', { waitUntil: 'networkidle' })
  await expect(page.locator('html')).toHaveAttribute('data-ods-variant', 'ink')
  await expect(page.locator('html')).toHaveAttribute('data-ods-ink', inkColor)
  await settle(page)
  await installHelpers(page)
}

const css = (locator: Locator, prop: string, pseudo?: string) => locator.evaluate((el, [prop, pseudo]) => getComputedStyle(el, pseudo).getPropertyValue(prop), [prop, pseudo] as const)
const box = (locator: Locator) => locator.evaluate((el) => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 100) / 100) })
/** What draws the line under a field: the mask, its height and its colour. */
const line = async (locator: Locator) => Promise.all(['content', 'mask-image', 'height', 'background-color'].map((p) => css(locator, p, '::after')))
const field = (page: Page, id: string) => page.locator(`[data-slot=root]:has(> #${id})`)

/** WCAG contrast of an element's text on every flat background under it, opacity included. */
const textContrast = (locator: Locator) => locator.evaluate((el) => {
  const { rgba } = (window as any).ods
  const over = (top: number[], under: number[], alpha = 1) => [0, 1, 2].map((i) => top[i] * (top[3] / 255) * alpha + under[i] * (1 - (top[3] / 255) * alpha)).concat(255)
  const chain: Element[] = []
  for (let e: Element | null = el; e; e = e.parentElement) chain.unshift(e)
  let bg = [255, 255, 255, 255]
  let opacity = 1
  for (const e of chain) {
    const cs = getComputedStyle(e)
    opacity *= Number(cs.opacity)
    bg = over(rgba(cs.backgroundColor), bg)
  }
  const fg = over(rgba(getComputedStyle(el).color), bg, opacity)
  const lum = (c: number[]) => {
    const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a)
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100
})

/** Best contrast with the page among the pixels of a clip: what a drawing paints there. */
async function strongest(page: Page, clip: { x: number, y: number, width: number, height: number }) {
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
    const colours = new Set<string>()
    for (let i = 0; i < data.length; i += 4) colours.add(`rgb(${data[i]}, ${data[i + 1]}, ${data[i + 2]})`)
    return Math.max(...[...colours].map((c) => ods.contrast(c, ground) as number))
  }, png)
}

for (const ink of INKS) for (const scheme of SCHEMES) {
  test(`ink ${ink} ${scheme}: text reaches 4.5:1 at rest, hovered and pressed`, async ({ page }) => {
    const messages = collect(page)
    await open(page, scheme, ink)
    const ratios: Record<string, number[]> = {}
    for (const button of await page.locator('[data-button]').all()) {
      const row = [await textContrast(button)]
      await button.hover()
      await settle(page)
      row.push(await textContrast(button))
      await page.mouse.down()
      await settle(page)
      row.push(await textContrast(button))
      await page.mouse.up()
      ratios[(await button.getAttribute('data-button'))!] = row
    }
    expect(Object.keys(ratios)).toHaveLength(42)
    await page.mouse.move(0, 0)
    for (const badge of await page.locator('[data-badge]').all()) ratios[`badge ${await badge.getAttribute('data-badge')}`] = [await textContrast(badge)]
    for (const alert of await page.locator('[data-alert]').all()) {
      ratios[`alert ${await alert.getAttribute('data-alert')}`] = [await textContrast(alert.locator('[data-slot=title]')), await textContrast(alert.locator('[data-slot=description]'))]
    }
    for (const slot of ['label', 'description', 'help', 'error']) ratios[`field ${slot}`] = [await textContrast(page.locator(`[data-ink=field] [data-slot=${slot}]`).first())]
    for (const id of ['ink-tabs', 'ink-tabs-link']) for (const tab of await page.locator(`#${id} [role=tab]`).all()) {
      // The thumb under the active pill tab is a sibling of the tab.
      const thumb = id === 'ink-tabs' && await tab.getAttribute('data-state') === 'active'
      ratios[`${id} ${await tab.textContent()}`] = [thumb ? await page.evaluate((s) => { const [a, b] = s.map((q) => getComputedStyle(document.querySelector(q)!)); return (window as any).ods.contrast(a.color, b.backgroundColor) as number }, [`#${id} [role=tab][data-state=active]`, `#${id} [data-slot=indicator]`]) : await textContrast(tab)]
    }
    for (const link of await page.locator('#ink-nav [data-slot=link]:not([data-disabled], [aria-disabled=true], :disabled)').all()) ratios[`nav ${(await link.textContent())?.trim()}`] = [await textContrast(link.locator('[data-slot=linkLabel]'))]
    for (const option of await page.locator('#ink-list [role=option]:not([data-disabled])').all()) ratios[`list ${(await option.textContent())?.trim()}`] = [await textContrast(option)]
    evidence(`ink/${ink}-${scheme}-text.json`, JSON.stringify(ratios, null, 2))
    expect(Object.entries(ratios).filter(([, row]) => !(Math.min(...row) >= 4.5))).toEqual([])
    expect(messages).toEqual([])
  })

  test(`ink ${ink} ${scheme}: drawn edges, field lines and checks reach 3:1 on the page`, async ({ page }) => {
    await open(page, scheme, ink)
    const seen: Record<string, number> = {}
    const at = async (name: string, locator: Locator, part: (b: { x: number, y: number, width: number, height: number }) => { x: number, y: number, width: number, height: number }) => {
      await locator.evaluate((el) => el.scrollIntoView({ block: 'center' }))
      seen[name] = await strongest(page, part((await locator.boundingBox())!))
    }
    // The middle of the left edge, away from corners and text.
    const edge = (b: { x: number, y: number, width: number, height: number }) => ({ x: b.x - 1, y: b.y + b.height / 2 - 4, width: 5, height: 8 })
    const under = (b: { x: number, y: number, width: number, height: number }) => ({ x: b.x + b.width / 2 - 20, y: b.y + b.height - 4, width: 40, height: 8 })
    for (const name of ['primary/outline', 'neutral/outline', 'success/solid', 'error/outline']) await at(name, page.locator(`[data-button="${name}"]`), edge)
    for (const id of ['ink-input', 'ink-invalid', 'ink-disabled', 'ink-readonly']) await at(id, field(page, id), under)
    for (const id of ['ink-select', 'ink-select-invalid', 'ink-select-menu', 'ink-textarea']) await at(id, id === 'ink-textarea' ? field(page, id) : page.locator(`#${id}`), under)
    for (const id of ['ink-check', 'ink-switch']) await at(id, page.locator(`#${id}`), (b) => b)
    await at('radio', page.locator('#ink-radio [role=radio]').nth(1), (b) => b)
    await at('listbox', page.locator('#ink-list'), edge)
    for (const [i, name] of ['chosen card', 'card'].entries()) await at(name, page.locator('#ink-radio-card [data-slot=item]').nth(i), edge)
    evidence(`ink/${ink}-${scheme}-edges.json`, JSON.stringify(seen, null, 2))
    // Disabled controls are exempt; the line must still show.
    expect(Object.entries(seen).filter(([name, r]) => !(r >= (name === 'ink-disabled' ? 1.5 : 3)))).toEqual([])
  })
}

for (const ink of INKS) for (const scheme of SCHEMES) {
  test(`ink ${ink} ${scheme}: an open or chosen button shows it at 3:1, unlike a press, and keeps its text at 4.5:1`, async ({ page }) => {
    await open(page, scheme, ink)
    const seen: Record<string, Record<string, number>> = {}
    const words = (on: boolean) => page.evaluate((on) => document.querySelectorAll<HTMLElement>('[data-ink=button] button').forEach((b) => { b.style.color = on ? '' : 'transparent' }), on)
    // The first button of each row carries the state as `aria-expanded`, the others as `aria-pressed`.
    const hold = (button: Locator, name: string, on: boolean) => button.evaluate((el, [state, on]) => { if (on) el.setAttribute(state, 'true'); else el.removeAttribute(state) }, [name.endsWith('solid') ? 'aria-expanded' : 'aria-pressed', on] as const)
    // The other roles are drawn as success, with their own pattern or sign.
    for (const button of await page.locator(':is([data-button^=primary], [data-button^=neutral], [data-button^=success], [data-button^=error], [data-icon-button^=primary])').all()) {
      const name = (await button.getAttribute('data-button')) ?? `${await button.getAttribute('data-icon-button')} icon`
      // The drawing alone: a change of the words does not count.
      await words(false)
      await page.mouse.move(0, 0)
      await settle(page)
      const rest = await crop(page, button)
      await button.hover()
      await page.mouse.down()
      await settle(page)
      const pressed = await crop(page, button)
      await page.mouse.up()
      await page.mouse.move(0, 0)
      const place = await box(button)
      await hold(button, name.replace(' icon', ''), true)
      await settle(page)
      const held = await crop(page, button)
      expect(await box(button), `${name}: no layout shift`).toEqual(place)
      seen[name] = { rest: await grown(button, rest, held), press: await grown(button, pressed, held) }
      await words(true)
      if (!name.endsWith('icon')) {
        await settle(page)
        seen[name].text = await textContrast(button)
        await button.hover()
        await settle(page)
        seen[name].hover = await textContrast(button)
        await page.mouse.down()
        await settle(page)
        seen[name].down = await textContrast(button)
        await page.mouse.up()
      }
      await hold(button, name.replace(' icon', ''), false)
    }
    evidence(`ink/${ink}-${scheme}-held.json`, JSON.stringify(seen, null, 2))
    expect(Object.entries(seen).filter(([, r]) => !(r.rest >= 1 && r.press >= 1 && Math.min(r.text ?? 21, r.hover ?? 21, r.down ?? 21) >= 4.5))).toEqual([])
  })
}

test('ink: hover, press and focus of a button redraw it without moving it', async ({ page }) => {
  await open(page, 'light')
  for (const name of ['primary/outline', 'neutral/solid', 'warning/solid', 'error/outline']) {
    const button = page.locator(`[data-button="${name}"]`)
    const [rest, place] = [await css(button, 'border-image-source'), await box(button)]
    expect(rest, name).toContain('data:image/svg+xml')
    await button.hover()
    await settle(page)
    expect(await css(button, 'border-image-source'), `${name}: bolder on hover`).not.toBe(rest)
    const hovered = await css(button, 'background-color')
    await page.mouse.down()
    await settle(page)
    expect(await css(button, 'background-color'), `${name}: washed when pressed`).not.toBe(hovered)
    expect(await box(button), `${name}: no layout shift`).toEqual(place)
    await page.mouse.up()
    await page.mouse.move(0, 0)
  }
  for (const [name, prop] of [['primary/ghost', 'scale'], ['primary/link', 'scale']] as const) {
    const button = page.locator(`[data-button="${name}"]`)
    const rest = await css(button, prop, '::before')
    await button.hover()
    await settle(page)
    expect(await css(button, prop, '::before'), `${name}: underlined on hover`).not.toBe(rest)
  }
  const icon = page.locator('[data-icon-button="neutral/ghost"]')
  expect(await css(icon, 'opacity', '::before')).toBe('0')
  await icon.hover()
  await settle(page)
  expect(Number(await css(icon, 'opacity', '::before')), 'an icon alone is circled').toBeGreaterThan(0.5)
  await page.mouse.move(0, 0)
  await page.keyboard.press('Shift')
  for (const name of ['primary/solid', 'primary/outline', 'neutral/ghost', 'primary/link']) {
    const button = page.locator(`[data-button="${name}"]`)
    await button.evaluate((el) => (el as HTMLElement).focus({ focusVisible: true } as FocusOptions))
    await settle(page)
    expect([await css(button, 'outline-style'), parseFloat(await css(button, 'outline-width')) >= 2], `${name}: focus outline`).toEqual(['solid', true])
  }
})

test('ink: each state of a field has its own line, and none moves the field', async ({ page }) => {
  await open(page, 'light')
  const input = field(page, 'ink-input')
  const place = await box(input)
  const lines: Record<string, string[]> = { rest: await line(input) }
  await input.hover()
  await settle(page)
  lines.hover = await line(input)
  await page.mouse.move(0, 0)
  await page.locator('#ink-input').focus()
  await settle(page)
  lines.focus = await line(input)
  expect(await box(input)).toEqual(place)
  expect(await css(page.locator('#ink-input'), 'outline-style'), 'the bold line replaces the outline').toBe('none')
  for (const state of ['invalid', 'disabled', 'readonly']) lines[state] = await line(field(page, `ink-${state}`))
  await page.locator('#ink-invalid').focus()
  await settle(page)
  lines['invalid, focused'] = await line(field(page, 'ink-invalid'))
  for (const [state, [content]] of Object.entries(lines)) expect(content, `${state}: drawn`).toBe('""')
  expect(new Set(Object.values(lines).map((l) => l.join('|'))).size, JSON.stringify(Object.fromEntries(Object.entries(lines).map(([k, l]) => [k, l.slice(2)])))).toBe(Object.keys(lines).length)

  const select = page.locator('#ink-select')
  const closed = await line(select)
  await select.click()
  await expect(page.getByRole('listbox').last()).toBeVisible()
  expect(await line(select), 'an open select keeps the bold line').not.toEqual(closed)
})

test('ink: success, info, warning and error differ by a sign or a pattern, not by colour alone', async ({ page }) => {
  await open(page, 'light')
  for (const [attribute, prop, pseudo, variant] of [['data-button', 'mask-image', '::before', 'ghost'], ['data-alert', 'mask-image', '::before', 'subtle'], ['data-badge', 'mask-image', '::before', 'soft']] as const) {
    const signs = await Promise.all(ROLES.map((r) => (attribute === 'data-button' ? css(page.locator(`[${attribute}="${r}/${variant}"]`), prop, '::after') : css(page.locator(`[${attribute}="${r}/${variant}"]`), prop, pseudo))))
    const [, , ...marked] = signs
    expect(new Set(marked).size, `${attribute}: one sign per role`).toBe(4)
  }
  const patterns = await Promise.all(['success', 'info', 'warning'].map((r) => css(page.locator(`[data-button="${r}/solid"]`), 'mask-image', '::before')))
  expect(new Set(patterns).size).toBe(3)
  const own = page.locator('[data-slot=root]', { hasText: 'Own icon' }).last()
  expect(await css(own, 'content', '::before'), 'an own icon replaces the sign').toBe('none')
})

test('ink: the check, the radio dot and the switch are drawn, and change with their state', async ({ page }) => {
  await open(page, 'light')
  const box = page.locator('#ink-check')
  await box.scrollIntoViewIfNeeded()
  expect(await css(box, 'mask-image', '::before')).toContain('data:image/svg+xml')
  const off = await strongest(page, (await box.boundingBox())!)
  expect(off).toBeGreaterThanOrEqual(3)
  await box.click()
  await expect(box).toHaveAttribute('data-state', 'checked')
  expect(await css(box.locator('[data-slot=indicator]'), 'mask-image', '::after'), 'the tick').toContain('data:image/svg+xml')
  const toggle = page.locator('#ink-switch')
  const thumb = toggle.locator('[data-slot=thumb]')
  const from = (await thumb.boundingBox())!.x
  await toggle.click()
  await settle(page)
  expect((await thumb.boundingBox())!.x).toBeGreaterThan(from)
  const icon = page.locator('#ink-switch-icon [data-slot=icon]')
  expect(await css(icon, 'opacity')).toBe('1')
  const [glyph, dot] = [await css(icon, 'color'), await css(page.locator('#ink-switch-icon [data-slot=thumb]'), 'background-color', '::before')]
  expect(await page.evaluate(([a, b]) => (window as any).ods.contrast(a, b) as number, [glyph, dot]), 'icon on the dot').toBeGreaterThanOrEqual(3)
})

test('ink: a button group keeps its row in every variant, and is spaced only in ink', async ({ page }) => {
  await open(page, 'light')
  const group = page.locator('[data-group]')
  // An inline-flex group computes to flex here: its parent is a flex row.
  for (const [variant, gap] of [['ink', '6px'], ['default', 'normal'], ['shadcn', 'normal'], ['zen', 'normal'], ['win', 'normal']]) {
    await page.click(`#v-${variant}`)
    await expect(page.locator('html')).toHaveAttribute('data-ods-variant', variant)
    expect([await css(group, 'display'), await css(group, 'column-gap')], variant).toEqual(['flex', gap])
  }
})

test('ink: menu and dialog are sheets with a drawn frame, and a hovered row is washed', async ({ page }) => {
  await open(page, 'light')
  await page.locator('#ink-menu').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const menu = page.getByRole('menu').first()
  expect(await css(menu, 'border-image-source')).toContain('data:image/svg+xml')
  expect(await css(menu, 'overflow-x')).not.toBe('scroll')
  const item = page.getByRole('menuitem', { name: 'Rename' })
  const rest = await css(item, 'background-color', '::before')
  await item.hover()
  await settle(page)
  expect(await css(item, 'background-color', '::before')).not.toBe(rest)
  expect(await css(item, 'mask-image', '::before')).toContain('data:image/svg+xml')
  await page.locator('#ink-modal').click()
  const dialog = page.getByRole('dialog', { name: 'Delete the note?' })
  await expect(dialog).toBeVisible()
  expect(await css(dialog, 'border-image-source')).toContain('data:image/svg+xml')
})

test('ink: no soft shadow is left under a dialog or a side sheet', async ({ page }) => {
  await open(page, 'light')
  for (const [id, name] of [['ink-modal', 'Delete the note?'], ['ink-slideover', 'Details']]) {
    await page.locator(`#${id}`).click()
    const dialog = page.getByRole('dialog', { name })
    await expect(dialog).toBeVisible()
    // Every layer, less its colour, is 0 wide: nothing is painted.
    const lengths = (await css(dialog, 'box-shadow')).replace(/rgba?\([^)]*\)|color\([^)]*\)/g, '').match(/-?[\d.]+px/g) ?? []
    expect(lengths.filter((l) => parseFloat(l) !== 0), id).toEqual([])
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }
})

test('ink: leaving the variant and coming back needs no reload and leaves nothing drawn elsewhere', async ({ page }) => {
  await open(page, 'light')
  const before = await snapshot(page, '[data-ink=button]')
  for (const variant of ['default', 'shadcn', 'zen', 'win']) {
    await page.click(`#v-${variant}`)
    await expect(page.locator('html')).toHaveAttribute('data-ods-variant', variant)
    await settle(page)
    const drawn = await page.evaluate(() => [...document.querySelectorAll('#ink *')].flatMap((el) => ['', '::before', '::after'].filter((p) => {
      const cs = getComputedStyle(el, p || undefined)
      return cs.borderImageSource !== 'none' || (p && cs.content !== 'none' && cs.maskImage.includes('data:'))
    }).map((p) => `${el.tagName}.${(el as HTMLElement).dataset.slot}${p}`)))
    expect(drawn, variant).toEqual([])
  }
  await page.click('#v-ink')
  await expect(page.locator('html')).toHaveAttribute('data-ods-variant', 'ink')
  await page.mouse.move(0, 0)
  expect(await snapshot(page, '[data-ink=button]')).toEqual(before)
})

test('ink, more contrast: the focus outline of a field comes back', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'media emulation is checked in Chromium')
  await open(page, 'light', 'charcoal', { contrast: 'more' })
  await page.keyboard.press('Shift')
  await page.locator('#ink-input').focus()
  await settle(page)
  expect(await css(page.locator('#ink-input'), 'outline-style')).toBe('solid')
})

test('ink, reduced motion: the pen underline appears at once', async ({ page }) => {
  await open(page, 'light', 'charcoal', { reducedMotion: 'reduce' })
  expect(await css(page.locator('[data-button="primary/ghost"]'), 'transition-property', '::before')).toBe('none')
})

test('ink, forced colours: no drawing is needed, every control has a system edge', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'media emulation is checked in Chromium')
  await open(page, 'light', 'charcoal', { forcedColors: 'active' })
  const edged = (selector: string) => page.locator(selector).first().evaluate((el) => {
    const cs = getComputedStyle(el)
    return (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none') || (parseFloat(cs.outlineWidth) > 0 && cs.outlineStyle !== 'none')
  })
  for (const selector of ['[data-button="primary/solid"]', '[data-button="primary/outline"]', '[data-button="error/solid"]', '#ink-input', '#ink-textarea', '#ink-select', '#ink-select-menu', '#ink-check', '#ink-switch', '#ink-card', '[data-badge="success/soft"]', '[data-alert="warning/subtle"]', '[role=menu]']) {
    expect.soft(await edged(selector), selector).toBe(true)
    expect.soft(await css(page.locator(selector).first(), 'border-image-source'), selector).toBe('none')
  }
})

test('ink: an open or chosen button keeps its sign under the pointer', async ({ page }) => {
  await open(page, 'light')
  for (const [name, state] of [['neutral/ghost', 'aria-pressed'], ['primary/link', 'aria-expanded'], ['primary/solid', 'aria-pressed'], ['error/outline', 'aria-expanded']] as const) {
    const button = page.locator(`[data-button="${name}"]`)
    await button.evaluate((el) => { el.style.color = 'transparent' })
    await button.hover()
    await settle(page)
    const rest = await crop(page, button)
    await button.evaluate((el, state) => el.setAttribute(state, 'true'), state)
    await settle(page)
    expect(await grown(button, rest, await crop(page, button)), `${name}, hovered`).toBeGreaterThanOrEqual(1)
  }
})

test('ink, forced colours: an open or chosen button has a thicker system edge', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'media emulation is checked in Chromium')
  await open(page, 'light', 'charcoal', { forcedColors: 'active' })
  for (const name of ['neutral/ghost', 'primary/solid', 'primary/link', 'error/outline']) {
    const button = page.locator(`[data-button="${name}"]`)
    for (const [state, value] of [['aria-pressed', 'true'], ['aria-expanded', 'true'], ['aria-selected', 'true'], ['aria-current', 'page'], ['data-state', 'on'], ['data-state', 'checked'], ['data-state', 'open'], ['data-selected', 'true']]) {
      const rest = await crop(page, button)
      await button.evaluate((el, [state, value]) => el.setAttribute(state, value), [state, value])
      await settle(page)
      expect.soft(await grown(button, rest, await crop(page, button), { band: 5 }), `${name} ${state}=${value}`).toBeGreaterThanOrEqual(1)
      await button.evaluate((el, state) => el.removeAttribute(state), state)
      await settle(page)
    }
  }
})

test('ink: a chosen button that is disabled has a bolder line of ink than the disabled one', async ({ page }) => {
  await open(page, 'light')
  for (const name of ['primary/solid', 'primary/outline', 'neutral/solid', 'neutral/ghost']) {
    const button = page.locator(`[data-button="${name}"]`)
    for (const off of ['disabled', 'aria-disabled']) {
      await button.evaluate((el, off) => el.setAttribute(off, 'true'), off)
      await settle(page)
      // The ink as the disabled button's opacity shows it on the page.
      const colour = await button.evaluate((el) => {
        const { rgba } = (window as any).ods
        const [ink, paper, opacity] = [rgba(getComputedStyle(el).color), rgba(getComputedStyle(document.body).backgroundColor), Number(getComputedStyle(el).opacity)]
        return `rgb(${[0, 1, 2].map((c) => Math.round(ink[c] * opacity + paper[c] * (1 - opacity))).join(' ')})`
      })
      const line = async () => { const shot = await crop(page, button); return grown(button, shot, shot, { band: 5, colour }) }
      const rest = await line()
      await button.evaluate((el) => el.setAttribute('aria-pressed', 'true'))
      await settle(page)
      expect.soft(await line() - rest, `${name}, ${off}`).toBeGreaterThanOrEqual(0.5)
      await button.evaluate((el, off) => ['aria-pressed', off].forEach((a) => el.removeAttribute(a)), off)
    }
  }
})

test('ink: a select draws a bolder line while its list is open', async ({ page }) => {
  await open(page, 'light')
  for (const id of ['ink-select', 'ink-select-menu']) {
    const trigger = page.locator(`button#${id}`)
    const rest = await crop(page, trigger)
    await trigger.click()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await settle(page)
    expect.soft(await grown(trigger, rest, await crop(page, trigger), { band: 5 }), id).toBeGreaterThanOrEqual(1)
    await page.keyboard.press('Escape')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await page.mouse.move(0, 0)
    await settle(page)
  }
})

test('ink: one important utility removes a drawn frame in every state', async ({ page }) => {
  await open(page, 'light')
  const button = page.locator('#ink-frameless')
  const drawn = () => css(button, 'border-image-source')
  expect(await drawn()).toBe('none')
  await button.hover()
  await settle(page)
  expect(await drawn(), 'hovered').toBe('none')
  for (const state of ['aria-expanded', 'aria-pressed', 'aria-disabled']) {
    await button.evaluate((el, state) => el.setAttribute(state, 'true'), state)
    await settle(page)
    expect(await drawn(), state).toBe('none')
    await button.evaluate((el, state) => el.removeAttribute(state), state)
  }
})
