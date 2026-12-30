// Focus indicators (WCAG 2.2 SC 1.4.11): on every variant, palette (shadcn base colours and accents,
// ink colours) and scheme, each control below focused from the keyboard shows an indicator of at
// least 3:1. The indicator is what focus adds: the outline, or a box-shadow layer absent at rest (a
// ring that appears or grows; zero-size layers excluded), or the ink skin's drawn line, whose growth is
// also counted in pixels. It is compared with the page under the control and, when it touches the
// control (outline offset of 0 or less, or a shadow), with the control's own fill. Computed styles do
// not prove that nothing clips the outline: the last tests sample pixels, with author colours and in
// forced colours.
import { INK_COLORS, SHADCN_ACCENTS, SHADCN_BASE_COLORS } from '@osmova/design-system'
import { type Locator, type Page, expect, test } from '@playwright/test'
import { ODS } from '../playwright.config'
import { SCHEMES, VARIANTS, crop, evidence, grown, installHelpers, seed, settle } from './support'

// `inner`: the element that takes focus, for a part that draws the focus of an element inside it.
// `onFill`: a solid part whose outline is drawn inside its edge, in the page colour, and seen against its fill only.
interface Control { path: string, target: string, inner?: string, invalid?: boolean, open?: boolean, onFill?: boolean }

const t1 = (target: string, extra: Partial<Control> = {}): Control => ({ path: '/tier1', target, ...extra })
const wrapper = (target: string, inner: string, extra: Partial<Control> = {}): Control => ({ path: '/focus', target, inner, ...extra })
const CONTROLS: Record<string, Control> = {
  'button-primary': t1('#t1-button'),
  'button-neutral': t1('#t1-button-neutral'),
  'button-outline': t1('#t1-button-outline'),
  'button-soft': t1('#t1-button-soft'),
  'button-ghost': t1('#t1-button-ghost'),
  'button-neutral-outline': t1('#t1-button-neutral-outline'),
  'button-neutral-ghost': t1('#t1-button-neutral-ghost'),
  'input': t1('#t1-input'),
  'input-invalid': t1('#t1-field-invalid-control', { invalid: true }),
  'textarea': t1('#t1-textarea'),
  'select': t1('#t1-select'),
  'select-invalid': t1('#t1-select-invalid', { invalid: true }),
  'checkbox': t1('#t1-checkbox'),
  'radio': t1('#t1-radio [data-slot=base]'),
  'switch': t1('#t1-switch'),
  // These set aria-invalid on their root or fieldset, not on the focused element.
  'pin-input-invalid': { path: '/focus', target: '#focus-pin-invalid [data-slot=base]', invalid: true },
  'radio-invalid': { path: '/focus', target: '#focus-radio-invalid [data-slot=base]', invalid: true },
  'tab': t1('#t1-tabs [data-slot=trigger]'),
  // `target` opens the popup; the measured element is the item the keyboard highlights in it.
  'dropdown-menu-item': t1('#t1-menu-trigger', { open: true }),
  'select-item': t1('#t1-select', { open: true }),
  'select-menu-item': { path: '/focus', target: '#focus-select-menu', open: true },
  // Nuxt UI marks these with `has-focus-visible:`: the measured element is the wrapper.
  'input-tags': wrapper('#focus-tags [data-slot=root]', 'input'),
  'input-tags-soft': wrapper('#focus-tags-soft [data-slot=root]', 'input'),
  'input-tags-invalid': wrapper('#focus-tags-invalid [data-slot=root]:has(> input)', 'input', { invalid: true }),
  'input-menu-multiple': wrapper('#focus-menu-multiple [data-slot=base]', 'input'),
  'input-date': wrapper('#focus-date [data-slot=base]', '[data-slot=segment][tabindex="0"]'),
  'input-time': wrapper('#focus-time [data-slot=base]', '[data-slot=segment][tabindex="0"]'),
  'input-rating': wrapper('#focus-rating [data-slot=item]', '[data-slot=indicator]'),
  'listbox-filter': wrapper('#focus-filter > [data-slot=root]', 'input'),
  'checkbox-card': wrapper('#focus-card > [data-slot=root]', '[role=checkbox]'),
  'user-link': wrapper('#focus-user > [data-slot=root]', 'a'),
  'chat-prompt': wrapper('#focus-prompt > [data-slot=root]', 'textarea'),
  'chat-prompt-editor': wrapper('#focus-prompt-editor > [data-slot=root]', '[contenteditable]'),
  'radio-card': wrapper('#focus-radio-card [data-slot=item]', '[role=radio]'),
  'page-feature-link': wrapper('#focus-feature > [data-slot=root]', 'a'),
  'chat-tool-card': wrapper('#focus-tool > [data-slot=root]', '[data-slot=trigger]'),
  // Linked cards: Nuxt UI names the direct link in the class; the prose parts render no data-slot.
  'page-card-link': wrapper('#focus-page-card > [data-slot=root]', 'a'),
  'page-card-outline-link': wrapper('#focus-page-card-field > [data-slot=root]', 'a'),
  'blog-post-link': wrapper('#focus-blog-post > [data-slot=root]', 'a'),
  'prose-card-link': wrapper('#focus-prose-card > div', 'a'),
  'prose-callout-link': wrapper('#focus-prose-callout > div', 'a'),
  'banner-link': wrapper('#focus-banner > [data-slot=root]', 'a', { onFill: true }),
}
const PATHS = [...new Set(Object.values(CONTROLS).map((c) => c.path))]

// Derived from the package's own lists: a palette it adds is gated without an edit here.
interface Palette { label: string, record: Record<string, string>, markers: Record<string, string> }
const PALETTES: Palette[] = VARIANTS.flatMap((variant): Palette[] => {
  if (variant === 'ink') {
    return INK_COLORS.map((inkColor) => ({ label: `ink/${inkColor}`, record: { variant, inkColor }, markers: { odsInk: inkColor } }))
  }
  if (variant === 'shadcn') {
    return SHADCN_BASE_COLORS.flatMap((shadcnBaseColor) => SHADCN_ACCENTS.map((shadcnAccent) => ({
      label: `shadcn/${shadcnBaseColor}/${shadcnAccent}`,
      record: { variant, shadcnBaseColor, shadcnAccent },
      markers: { odsShadcnBaseColor: shadcnBaseColor, odsShadcnAccent: shadcnAccent },
    })))
  }
  return [{ label: variant, record: { variant }, markers: {} }]
})
// The runtime writes no marker for these defaults.
const UNMARKED: Record<string, string> = { odsInk: 'charcoal', odsShadcnBaseColor: 'neutral', odsShadcnAccent: 'none' }

const POPUP = '[data-reka-popper-content-wrapper]'
const ITEM = `${POPUP} [data-slot=item]:not([data-disabled])`

async function open(page: Page, path: string, palette: Palette, mode: string) {
  await seed(page, ODS, { ...palette.record, mode })
  await page.goto(path, { waitUntil: 'networkidle' })
  await installHelpers(page)
  const html = await page.evaluate(() => ({ ...document.documentElement.dataset }))
  expect(html.odsVariant).toBe(palette.record.variant)
  expect(html.odsScheme).toBe(mode)
  for (const [key, value] of Object.entries(palette.markers)) expect(html[key] ?? UNMARKED[key], `${palette.label} ${key}`).toBe(value)
}

/** The element's outline and box-shadow layers, its own fill, and the opaque colour under it. */
const paints = (target: Locator) => target.evaluate((el) => {
  const { ods } = window as any
  const cs = getComputedStyle(el)
  const out: Array<{ colour: string, css: string, touches: boolean }> = []
  if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) {
    out.push({ colour: cs.outlineColor, css: `outline ${cs.outlineColor} ${cs.outlineWidth} ${cs.outlineOffset}`, touches: parseFloat(cs.outlineOffset) <= 0 })
  }
  // The ink skin draws a field's line with a mask, on the trigger or on the wrapper of its input.
  for (const box of el.matches('input, textarea') ? [el, el.parentElement!] : [el]) {
    const line = getComputedStyle(box, '::after')
    if (line.content !== 'none' && line.maskImage.includes('data:')) {
      out.push({ colour: line.backgroundColor, css: `line ${line.backgroundColor} ${line.height} ${line.maskSize} ${line.maskImage.length}`, touches: true })
    }
  }
  // It draws the box of a check or a radio the same way, on ::before.
  const before = getComputedStyle(el, '::before')
  const outlined = el.matches('[role=radio], [role=checkbox]') && before.content !== 'none' && before.maskImage.includes('data:')
  if (outlined) out.push({ colour: before.backgroundColor, css: `line ${before.backgroundColor} ${before.maskImage.length}`, touches: true })
  // Each shadow layer whole (a ring that only grows on focus is an indicator too), keyed by its colour.
  let depth = 0
  let layer = ''
  for (const ch of cs.boxShadow === 'none' ? '' : `${cs.boxShadow},`) {
    if (ch === ',' && depth === 0) {
      const colour = /(?:rgba?|oklab|oklch|lab|lch|hsla?|color)\([^()]*\)/.exec(layer)?.[0]
      if (colour && !/^\s*-?[\d.]+px\s+-?[\d.]+px\s+0px\s+0px/.test(layer.replace(colour, '').trim())) out.push({ colour, css: `shadow ${layer.trim()}`, touches: true })
      layer = ''
      continue
    }
    depth += ch === '(' ? 1 : ch === ')' ? -1 : 0
    layer += ch
  }
  const over = (top: number[], under: number[]) => under.map((v, i) => Math.round(top[i] * (top[3] / 255) + v * (1 - top[3] / 255)))
  const layers: number[][] = []
  for (let n: Element | null = el.parentElement; n; n = n.parentElement) {
    const c = ods.rgba(getComputedStyle(n).backgroundColor)
    if (c[3] > 0) layers.push(c)
    if (c[3] === 255) break
  }
  const page = layers.reduceRight((acc, c) => over(c, acc), [255, 255, 255])
  // Menu items paint their fill on ::before.
  const own = [cs, ...(before.content === 'none' || outlined ? [] : [before])].reduce((acc, s) => over(ods.rgba(s.backgroundColor), acc), page)
  return { paints: out, page: `rgb(${page.join(' ')})`, own: `rgb(${own.join(' ')})`, error: ods.resolve('var(--ods-stroke-error)') as string }
})
type Paints = Awaited<ReturnType<typeof paints>>

async function blur(page: Page) {
  if (await page.locator(POPUP).count()) await page.keyboard.press('Escape')
  await expect(page.locator(POPUP)).toHaveCount(0)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await page.mouse.move(0, 0)
  await settle(page)
}

/** Focuses the control from the keyboard; `rest` runs on the unfocused element just before. */
async function focus<T>(page: Page, name: string, c: Control, rest: (el: Locator) => Promise<T>): Promise<{ target: Locator, rest: T }> {
  await blur(page)
  const trigger = page.locator(c.target).first()
  if (!c.open) {
    const before = await rest(trigger)
    await page.keyboard.press('Shift')
    const inner = c.inner ? trigger.locator(c.inner).first() : trigger
    await inner.focus()
    await settle(page)
    expect(await inner.evaluate((el) => el.matches(':focus-visible')), `${name} focus-visible`).toBe(true)
    if (c.invalid) expect(await inner.evaluate((el) => !!el.closest('[aria-invalid=true]')), `${name} invalid`).toBe(true)
    return { target: trigger, rest: before }
  }
  await trigger.focus()
  await page.keyboard.press('Enter')
  const highlighted = page.locator(`${ITEM}[data-highlighted]`)
  await expect(highlighted, `${name}: one highlighted item`).toHaveCount(1)
  await settle(page)
  // The next item, still at rest; then ArrowDown highlights it.
  const id = await highlighted.evaluate((el, selector) => {
    const items = [...document.querySelectorAll(selector)]
    const next = items[items.indexOf(el) + 1]
    next.setAttribute('data-gate', '')
    return next.textContent
  }, ITEM)
  const target = page.locator('[data-gate]')
  const before = await rest(target)
  await page.keyboard.press('ArrowDown')
  await expect(target, `${name}: ${id} highlighted`).toHaveAttribute('data-highlighted', '')
  await settle(page)
  return { target, rest: before }
}

/** Best added paint: its contrast against the page, and against the control's fill where it touches it. */
async function indicator(page: Page, rest: Paints, focused: Paints) {
  const added = focused.paints.filter((p) => !rest.paints.some((r) => r.css === p.css))
  const rated = await page.evaluate(([list, under, own]) => list.map((p) => {
    const { contrast } = (window as any).ods
    return { css: p.css, ratio: Math.min(contrast(p.colour, under), p.touches ? contrast(p.colour, own) : Infinity) as number }
  }), [added, focused.page, focused.own] as const)
  return { ratio: Math.max(0, ...rated.map((r) => r.ratio)), added: rated, page: focused.page, own: focused.own }
}

for (const palette of PALETTES) {
  for (const scheme of SCHEMES) {
    test(`${palette.label} ${scheme}: every focused control shows a 3:1 indicator`, async ({ page }) => {
      const report: Record<string, unknown> = {}
      for (const path of PATHS) {
        await open(page, path, palette, scheme)
        for (const [name, c] of Object.entries(CONTROLS).filter(([, x]) => x.path === path)) {
          const { target, rest: { rest, shot } } = await focus(page, name, c, async (el) => {
            const rest = await paints(el)
            return { rest, shot: rest.paints.some((p) => p.css.startsWith('line')) && !c.open ? await crop(page, el) : null }
          })
          const focused = await paints(target)
          const got = await indicator(page, rest, c.onFill ? { ...focused, page: focused.own } : focused)
          report[name] = got
          expect.soft(got.ratio, `${name}: focus indicator ${got.added.map((a) => a.css).join(', ') || 'none'} on ${got.page}, fill ${got.own}`).toBeGreaterThanOrEqual(3)
          // Ink marks the focus of a ruled field by its bold line, without the outline: the line must really grow.
          const lined = shot && !got.added.some((a) => a.css.startsWith('outline'))
          if (lined) expect.soft(await grown(target, shot, await crop(page, target), { band: 5 }), `${name}: pixels the drawn line gains, as a thickness`).toBeGreaterThanOrEqual(1)
          if (c.inner && !lined) {
            // Same outline as a field that takes focus itself, not only a passing ratio.
            const outline = await target.evaluate((el, colour) => {
              const { ods } = window as any
              const cs = getComputedStyle(el)
              return { focusColour: ods.same(cs.outlineColor, ods.resolve(colour)), width: parseFloat(cs.outlineWidth) === ods.length('var(--ods-focus-ring-width)'), style: cs.outlineStyle }
            }, c.onFill ? 'var(--ods-surface-0)' : 'var(--ods-stroke-focus)')
            expect.soft(outline, `${name}: outline from the ODS focus tokens`).toEqual({ focusColour: true, width: true, style: 'solid' })
          }
          if (!c.invalid) continue
          // A focused invalid field still shows the error colour, on its edge.
          const edges = await page.evaluate(([list, error, own]) => {
            const { same, contrast } = (window as any).ods
            return list.filter((p) => (p.css.startsWith('line') || (p.css.startsWith('shadow') && p.css.includes('inset'))) && same(p.colour, error)).map((p) => contrast(p.colour, own) as number)
          }, [focused.paints, focused.error, focused.own] as const)
          expect.soft(Math.max(0, ...edges), `${name}: error edge ${focused.error} while focused, among ${focused.paints.map((p) => p.css).join(', ')}`).toBeGreaterThanOrEqual(3)
          // A drawn line can be set and yet clipped: its pixels are read.
          if (focused.paints.some((p) => p.css.startsWith('line'))) {
            const now = await crop(page, target)
            expect.soft(await grown(target, now, now, { band: 5, colour: focused.error }), `${name}: painted error line, as a thickness`).toBeGreaterThanOrEqual(1)
          }
        }
      }
      evidence(`focus/${palette.label.replaceAll('/', '-')}-${scheme}.json`, JSON.stringify(report, null, 2))
    })
  }
}

/**
 * Pixel proof: on each side's midpoint, the best contrast between focused and rest pixels across the
 * outline band. A side the outline does not reach (clipped, covered) gives 1.
 */
async function sides(page: Page, target: Locator, before: Buffer, after: Buffer) {
  return target.evaluate(async (el, shots) => {
    const read = async (b64: string) => {
      const image = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/png' }))
      const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d')!
      ctx.drawImage(image, 0, 0)
      return (x: number, y: number) => `rgb(${[...ctx.getImageData(x, y, 1, 1).data].slice(0, 3).join(' ')})`
    }
    const [rest, focused] = await Promise.all(shots.map(read))
    const cs = getComputedStyle(el)
    const box = el.getBoundingClientRect()
    const from = parseFloat(cs.outlineOffset)
    const to = from + parseFloat(cs.outlineWidth)
    const [cx, cy] = [box.x + box.width / 2, box.y + box.height / 2]
    const at = { top: (d: number) => [cx, box.top - d], bottom: (d: number) => [cx, box.bottom + d], left: (d: number) => [box.left - d, cy], right: (d: number) => [box.right + d, cy] }
    return Object.fromEntries(Object.entries(at).map(([side, point]) => {
      let best = 1
      for (let d = from + 0.5; d < to; d++) {
        const [x, y] = point(d).map(Math.floor)
        best = Math.max(best, (window as any).ods.contrast(focused(x, y), rest(x, y)))
      }
      return [side, best]
    }))
  }, [before.toString('base64'), after.toString('base64')])
}

for (const forced of [false, true]) {
  test(`default light${forced ? ', forced colours' : ''}: the outline is painted on all four sides of every control`, async ({ page }) => {
    const report: Record<string, unknown> = {}
    for (const path of PATHS) {
      await page.setViewportSize({ width: 1280, height: 2400 })
      await open(page, path, { label: 'default', record: { variant: 'default' }, markers: {} }, 'light')
      if (forced) {
        await page.emulateMedia({ colorScheme: 'light', forcedColors: 'active' })
        expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true)
      }
      for (const [name, c] of Object.entries(CONTROLS).filter(([, x]) => x.path === path)) {
        const { target, rest } = await focus(page, name, c, () => page.screenshot())
        const shot = await page.screenshot()
        const got = await sides(page, target, rest, shot)
        report[name] = got
        evidence(`focus/pixels${forced ? '-forced' : ''}/${name}.png`, shot)
        for (const [side, ratio] of Object.entries(got)) expect.soft(ratio, `${name}: ${side} edge of the outline`).toBeGreaterThanOrEqual(3)
      }
    }
    evidence(`focus/pixels${forced ? '-forced' : ''}.json`, JSON.stringify(report, null, 2))
  })
}

test.describe('a wrapper reacts to the focused element, not to another one inside it', () => {
  test.beforeEach(async ({ page }) => {
    await open(page, '/focus', { label: 'zen', record: { variant: 'zen' }, markers: {} }, 'light')
    await blur(page)
    await page.keyboard.press('Shift')
  })
  const ring = (target: Locator, token: string) => target.evaluate((el, name) => {
    const { ods } = window as any
    return ods.same(getComputedStyle(el).getPropertyValue('--tw-ring-color'), ods.resolve(`var(${name})`)) as boolean
  }, token)

  test('ChatTool card: the error ring only while its invalid field has focus', async ({ page }) => {
    const card = page.locator('#focus-tool > [data-slot=root]')
    await expect(page.locator('#focus-tool-invalid')).toHaveAttribute('aria-invalid', 'true')
    await page.locator('#focus-tool-valid').focus()
    await settle(page)
    expect(await ring(card, '--ods-stroke-focus'), 'valid field focused').toBe(true)
    await page.locator('#focus-tool-invalid').focus()
    await settle(page)
    expect(await ring(card, '--ods-stroke-error'), 'invalid field focused').toBe(true)
  })

  test('linked PageCard: unchanged while a field inside it has focus', async ({ page }) => {
    const card = page.locator('#focus-page-card-field > [data-slot=root]')
    const rest = (await paints(card)).paints
    await card.locator('textarea').focus()
    await settle(page)
    expect((await paints(card)).paints).toEqual(rest)
  })
})

for (const scheme of SCHEMES) {
  test.describe(`every variant, ${scheme}`, () => {
    const each = async (page: Page, run: (variant: string) => Promise<void>) => {
      for (const variant of VARIANTS) {
        await open(page, '/focus', { label: variant, record: { variant }, markers: {} }, scheme)
        await blur(page)
        await page.keyboard.press('Shift')
        await run(variant)
      }
    }

    test('an invalid field keeps its error edge while a button inside it has focus', async ({ page }) => {
      await each(page, async (variant) => {
        for (const [root, part] of [['#focus-tags-button', '[data-slot=root]:has(> input)'], ['#focus-menu-button', '[data-slot=base]:has(> input, > * > input)']]) {
          const field = page.locator(`${root} ${part}`).first()
          await expect(field.locator('input')).toHaveAttribute('aria-invalid', 'true')
          const button = field.locator('button').last()
          await button.focus()
          await settle(page)
          expect(await button.evaluate((el) => el.matches(':focus-visible')), `${variant} ${root} button focused`).toBe(true)
          const { paints: list, error } = await paints(field)
          const edge = await page.evaluate(([layers, colour]) => layers.some((p) => (p.css.startsWith('line') || (p.css.startsWith('shadow') && p.css.includes('inset'))) && (window as any).ods.same(p.colour, colour)), [list, error] as const)
          expect.soft(edge, `${variant} ${root}: error edge ${error} among ${list.map((p) => p.css).join(', ')}`).toBe(true)
        }
      })
    })

    test('an app element with the state class of the linked cards keeps its own outline and ring', async ({ page }) => {
      await each(page, async (variant) => {
        const item = page.locator('#focus-app-link')
        await item.locator('a').focus()
        await settle(page)
        const list = (await paints(item)).paints
        const own = await page.evaluate((layers) => {
          const { ods } = window as any
          return layers.map((p) => [p.css.split(' ')[0], ods.same(p.colour, ods.resolve('var(--color-red-500)'))])
        }, list)
        expect.soft(own, `${variant}: ${list.map((p) => p.css).join(', ')}`).toEqual([['outline', true], ['shadow', true]])
        expect.soft(await item.evaluate((el) => getComputedStyle(el).outlineWidth), `${variant}: outline width`).toBe('2px')
      })
    })
  })
}

// Which list items show the indicator: the one the keyboard is on, and nothing else.
const outlined = async (page: Page) => {
  await settle(page)
  return page.locator('[data-slot=item]').evaluateAll((els) => els.filter((el) => {
    const cs = getComputedStyle(el)
    return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 && (window as any).ods.rgba(cs.outlineColor)[3] > 0
  }).map((el) => el.textContent!.trim()))
}
const active = (page: Page) => page.evaluate(() => document.activeElement?.textContent?.trim())
const option = (page: Page, root: string, name: string) => page.locator(root).getByRole('option', { name, exact: true })
const menuitem = (page: Page, name: string) => page.getByRole('menuitem', { name, exact: true })

test.describe('list items show one indicator, only where the keyboard is', () => {
  test.beforeEach(async ({ page }) => {
    await open(page, '/focus', { label: 'default', record: { variant: 'default' }, markers: {} }, 'light')
    await blur(page)
  })

  test('Listbox and CommandPalette without focus: none, at rest and under the pointer', async ({ page }) => {
    // Reka highlights an item on mount, without focus: the state under test.
    await expect(page.locator('#focus-listbox [data-highlighted]')).toHaveText('Two')
    await expect(page.locator('#focus-palette [data-highlighted]')).toHaveText('One')
    expect(await outlined(page), 'on load').toEqual([])
    for (const root of ['#focus-listbox', '#focus-palette']) {
      await option(page, root, 'Three').hover()
      await expect(option(page, root, 'Three')).toHaveAttribute('data-highlighted', '')
      expect(await outlined(page), `${root} hovered`).toEqual([])
    }
  })

  test('Listbox: the focused item, also while the pointer is on another', async ({ page }) => {
    await page.keyboard.press('Shift')
    await option(page, '#focus-listbox', 'Two').focus()
    expect(await outlined(page)).toEqual(['Two'])
    await page.keyboard.press('ArrowDown')
    expect(await outlined(page)).toEqual(['Three'])
    await option(page, '#focus-listbox', 'One').hover()
    await expect(option(page, '#focus-listbox', 'One')).toHaveAttribute('data-highlighted', '')
    expect(await active(page)).toBe('Three')
    expect(await outlined(page), 'One hovered').toEqual(['Three'])
  })

  test('CommandPalette: the active option while its input has focus, none from its close button', async ({ page }) => {
    await page.locator('#focus-palette input').focus()
    await page.keyboard.press('ArrowDown')
    expect(await outlined(page)).toEqual(['Two'])
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => document.activeElement?.matches('#focus-palette button'))).toBe(true)
    await expect(page.locator('#focus-palette [data-highlighted]')).toHaveCount(1)
    expect(await outlined(page), 'close button focused').toEqual([])
  })

  test('InputMenu: the active option, although its input is outside the popup', async ({ page }) => {
    await page.locator('#focus-input-menu').focus()
    await page.keyboard.press('ArrowDown')
    await expect(page.locator(`${ITEM}[data-highlighted]`)).toHaveCount(1)
    await page.keyboard.press('ArrowDown')
    expect(await outlined(page)).toEqual([await page.locator(`${ITEM}[data-highlighted]`).textContent()])
  })

  test('SelectMenu without a search input: the focused item, also while the pointer is on another', async ({ page }) => {
    await page.locator('#focus-select-plain').focus()
    await page.keyboard.press('Enter')
    await expect(option(page, POPUP, 'Two')).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('ArrowDown')
    expect(await outlined(page)).toEqual(['Three'])
    await option(page, POPUP, 'One').hover()
    await expect(option(page, POPUP, 'One')).toHaveAttribute('data-highlighted', '')
    expect(await outlined(page), 'One hovered').toEqual(['Three'])
  })

  test('DropdownMenu opened and hovered with the pointer: none', async ({ page }) => {
    await page.locator('#focus-menu-trigger').click()
    for (const name of ['Plain', 'Last']) {
      await menuitem(page, name).hover()
      await expect(menuitem(page, name)).toHaveAttribute('data-highlighted', '')
      expect(await outlined(page), `${name} hovered`).toEqual([])
    }
  })

  test('DropdownMenu from the keyboard: skips the disabled item, and an open submenu takes the indicator from its trigger', async ({ page }) => {
    await page.locator('#focus-menu-trigger').focus()
    await page.keyboard.press('Enter')
    await expect(menuitem(page, 'Plain')).toBeFocused()
    expect(await outlined(page)).toEqual(['Plain'])
    await page.keyboard.press('ArrowDown')
    await expect(menuitem(page, 'More')).toBeFocused()
    expect(await outlined(page)).toEqual(['More'])
    await page.keyboard.press('ArrowRight')
    await expect(menuitem(page, 'Child')).toBeFocused()
    // The trigger stays highlighted: only the open state tells it apart from an active item.
    await expect(menuitem(page, 'More')).toHaveAttribute('data-state', 'open')
    expect(await outlined(page), 'submenu open').toEqual(['Child'])
  })

  test('a disabled item shows none, even highlighted', async ({ page }) => {
    await page.locator('#focus-menu-trigger').focus()
    await page.keyboard.press('Enter')
    const disabled = menuitem(page, 'Disabled')
    await expect(disabled).toHaveAttribute('data-disabled', '')
    // Reka never highlights one; an app or another library with the same markup can.
    await disabled.evaluate((el) => el.setAttribute('data-highlighted', ''))
    expect(await outlined(page)).toEqual(['Plain'])
  })
})

for (const variant of ['ink', 'zen'] as const) {
  test.describe(`${variant}: the pointer hides the frame of the item under it, the keyboard brings it back`, () => {
    test.beforeEach(async ({ page }) => {
      await open(page, '/focus', { label: variant, record: { variant }, markers: {} }, 'light')
      await blur(page)
    })
    const hovered = async (page: Page, item: Locator, name: string) => {
      await item.hover()
      await expect(item).toHaveAttribute('data-highlighted', '')
      expect(await outlined(page), `${name} hovered`).toEqual([])
    }
    /** Leaves the item with the keyboard and comes back to it; the pointer does not move. */
    const revisited = async (page: Page, item: Locator, name: string, [away, back] = ['ArrowUp', 'ArrowDown']) => {
      await page.keyboard.press(away)
      await expect(item).not.toHaveAttribute('data-highlighted', '')
      expect(await outlined(page), `${name} left`).toHaveLength(1)
      await page.keyboard.press(back)
      await expect(item).toHaveAttribute('data-highlighted', '')
      expect(await item.evaluate((el) => el.matches(':hover')), `${name} still under the pointer`).toBe(true)
      expect(await outlined(page), `${name} reached with the arrows`).toEqual([(await item.textContent())!.trim()])
    }

    test('a finger or a pen on the screen leaves the frame the arrows brought back', async ({ page }) => {
      await page.locator('#focus-palette input').click()
      const two = option(page, '#focus-palette', 'Two')
      await hovered(page, two, 'palette')
      await revisited(page, two, 'palette')
      for (const [pointerType, pointerId] of [['touch', 21], ['pen', 22]] as const) {
        for (const clientY of [3, 9]) {
          await page.evaluate((init) => document.body.dispatchEvent(new PointerEvent('pointermove', { ...init, bubbles: true, clientX: 3, buttons: 1 })), { pointerType, pointerId, clientY })
        }
        expect(await outlined(page), pointerType).toEqual(['Two'])
      }
    })

    test('CommandPalette and a filtered SelectMenu, whose field keeps focus', async ({ page }) => {
      await page.locator('#focus-palette input').click()
      const two = option(page, '#focus-palette', 'Two')
      await hovered(page, two, 'palette')
      await revisited(page, two, 'palette')
      await hovered(page, option(page, '#focus-palette', 'Three'), 'palette, pointer again')
      await blur(page)
      await page.locator('#focus-input-menu').click()
      await page.keyboard.press('ArrowDown')
      await expect(page.locator(ITEM).nth(1)).toBeVisible()
      await hovered(page, page.locator(ITEM).nth(1), 'input menu')
      await revisited(page, page.locator(ITEM).nth(1), 'input menu')
    })

    test('Listbox and DropdownMenu, whose items take focus', async ({ page }) => {
      await page.locator('#focus-menu-trigger').click()
      const last = menuitem(page, 'Last')
      await hovered(page, last, 'menu')
      await revisited(page, last, 'menu')
      await blur(page)
      await page.keyboard.press('Shift')
      await option(page, '#focus-listbox', 'One').focus()
      const two = option(page, '#focus-listbox', 'Two')
      await two.hover()
      await expect(two).toHaveAttribute('data-highlighted', '')
      expect(await outlined(page), 'listbox hovered').toEqual(['One'])
      await revisited(page, two, 'listbox', ['ArrowDown', 'ArrowUp'])
    })

    test('without the marker of the Vue plugin the frame stays while the field has focus', async ({ page }) => {
      await page.locator('#focus-palette input').click()
      await option(page, '#focus-palette', 'Two').hover()
      await page.evaluate(() => document.documentElement.removeAttribute('data-ods-pointer'))
      expect(await outlined(page)).toEqual(['Two'])
      await page.evaluate(() => (document.activeElement as HTMLElement).blur())
      expect(await outlined(page), 'a plain hover, no focus').toEqual([])
    })
  })
}
