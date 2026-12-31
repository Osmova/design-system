// Zen and ink in one app: each looks as it does in an app that has it alone, at rest and in every state, and the
// variant switches without a reload. run-packed.mjs first builds the app with one variant and one skin
// (ODS_PAIR_ALONE), where this spec records the reference, then with both, in each order.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { collect, seed } from './support'

type Paint = Record<string, string>
const VARIANTS = ['zen', 'ink'] as const
const PARTS = ['page', 'popups', 'modal', 'slideover', 'toast'] as const
const ROOT = { page: '#pair', popups: '#pair', modal: '#pair', slideover: '#pair', toast: '[data-slot=viewport]:has([data-slot=title])' }
const alone = process.env.ODS_PAIR_ALONE
const reference = process.env.ODS_PAIR_REFERENCE
if (!reference) throw new Error('ODS_PAIR_REFERENCE is not set: run scripts/run-packed.mjs')

/** Computed paint and boxes of the elements that match (with their descendants unless `own`), and of their pseudo-elements. */
const read = (page: Page, selector: string, prefix: string, own = false) => page.evaluate(([selector, prefix, own, webkit]) => {
  const PROPS = ['color', 'background-color', 'background-image', 'background-size', 'background-position', 'background-repeat', 'border-image-source', 'border-image-width', 'border-image-outset', 'border-top-width', 'border-top-style', 'border-top-color', 'border-bottom-width', 'border-bottom-color', 'border-radius', 'box-shadow', 'outline-style', 'outline-color', 'outline-width', 'outline-offset', 'opacity', 'filter', 'backdrop-filter', 'padding', 'margin', 'gap', 'font-family', 'font-size', 'font-weight', 'line-height', 'text-align', 'justify-content', 'width', 'height', 'min-height', 'display', 'position', 'overflow-x', 'translate', 'scale', 'top', 'left', 'text-decoration-line', 'z-index', 'cursor']
  const out: Record<string, string> = {}
  const walk = (el: Element, path: string) => {
    // Clipped away whole, kept for screen readers: its pseudo-elements paint nothing.
    const clipped = getComputedStyle(el).clipPath === 'inset(50%)'
    for (const pseudo of clipped ? [''] : ['', '::before', '::after']) {
      const cs = getComputedStyle(el, pseudo || undefined)
      if (pseudo && cs.content === 'none') continue
      // Layers that paint nothing are written in several ways.
      const same = (p: string, v: string) => {
        if (p === 'box-shadow') return v.split(/,(?![^(]*\))/).map((l) => l.trim()).filter((l) => !/^rgba\(0, 0, 0, 0\)|^none$|(^| )0px 0px 0px 0px( inset)?$/.test(l)).join(', ')
        // WebKit places the same box at 378px or 377.953px. The others are compared exactly.
        if (webkit && /^(width|height|top|right|bottom|left)$/.test(p)) return v.replace(/[\d.]+(?=px)/g, (n) => `${Math.round(Number(n) * 10) / 10}`)
        if (v === 'none' && (p === 'scale' || p === 'translate')) return p === 'scale' ? '1' : '0px'
        const unseen = /^background-(size|position|repeat)$/.test(p) ? cs.backgroundImage === 'none' : /^border-.*-color$/.test(p) ? cs.getPropertyValue(p.replace('color', 'width')) === '0px' : p.startsWith('outline-') && cs.outlineStyle === 'none'
        return unseen ? '' : v
      }
      for (const p of pseudo ? [...PROPS, 'content', 'mask-image', 'mask-size', 'clip-path'] : PROPS) out[`${path}${pseudo} ${p}`] = same(p, cs.getPropertyValue(p))
    }
    if (!own) [...el.children].forEach((child, i) => walk(child, `${path}>${(child as HTMLElement).dataset.slot ?? child.tagName.toLowerCase()}:${i}`))
  }
  document.querySelectorAll(selector).forEach((el, i) => walk(el, `${prefix}${i}`))
  return out
}, [selector, prefix, own, page.context().browser()!.browserType().name() === 'webkit'] as const)

const CONTROL = '#pair :is(button, a, input, textarea, [role=option], [role=menuitem])'
/** The page at rest, then each control under the pointer, held down and focused from the keyboard. */
async function look(page: Page, part: typeof PARTS[number]) {
  if (part === 'page') {
    // Park on a real element outside the sample after the last pass scrolled the page.
    await page.locator('#merge-none').hover()
    await expect(page.locator('#pair button:hover')).toHaveCount(0)
  } else {
    await page.mouse.move(0, 0)
  }
  const out: Paint = await read(page, ROOT[part], part)
  if (part === 'popups') {
    // Above the open lists, which take the pointer.
    await page.evaluate(() => document.querySelector('#context')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 700, clientY: 900 })))
    const menus = page.locator('[role=menu]')
    await expect(menus).toHaveCount(1)
    for (const [i, key] of ['ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowDown'].entries()) {
      await page.keyboard.press(key)
      await expect(menus).toHaveCount(key === 'ArrowRight' ? 2 : 1)
      Object.assign(out, await read(page, '[role=menu]', `menu ${i} ${key} `))
    }
    await page.keyboard.press('Escape')
    const options = page.locator('#pair [role=option]')
    for (let i = 0; i < await options.count(); i++) {
      await options.nth(i).hover({ force: true })
      Object.assign(out, await read(page, '#pair [role=option]', `option ${i} hovered `))
    }
    return out
  }
  if (part !== 'page') return out
  // Numbered once: a menu that closes must not shift the others.
  const total = await page.locator(CONTROL).evaluateAll((all) => all.map((el, i) => el.setAttribute('data-control', `${i}`)).length)
  // The control, the parts it is made of, and the field that holds it.
  const state = async (name: string) => Object.assign(out, await read(page, '[data-look], [data-look] *, :has(> [data-look])', `${name} `, true))
  // Null for a control that is gone: moving the focus closes the menu.
  const mark = (i: number) => page.evaluate((i) => {
    document.querySelector('[data-look]')?.removeAttribute('data-look')
    const el = document.querySelector<HTMLElement>(`[data-control="${i}"]`)
    if (!el) return null
    el.setAttribute('data-look', '')
    // The page is taller than the window: a pointer beside the control would press nothing.
    el.scrollIntoView({ block: 'nearest' })
    const r = el.getBoundingClientRect()
    const disabled = el.matches(':disabled, [data-disabled], [aria-disabled=true]')
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, held: el.matches('button:not([role], [aria-haspopup], [data-slot=trailing])') && !disabled, menu: el.matches('[role=menuitem]'), disabled }
  }, i)
  for (let i = 0; i < total; i++) {
    const at = await mark(i)
    if (!at) continue
    await page.mouse.move(at.x, at.y)
    await state(`hover ${i}`)
    if (!at.held) continue
    await page.mouse.down()
    await state(`held ${i}`)
    await page.mouse.up()
  }
  await page.mouse.move(0, 0)
  await page.keyboard.press('Tab')
  for (let i = 0; i < total; i++) {
    const at = await mark(i)
    if (!at || at.menu || at.disabled) continue
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-look]')!.focus())
    await state(`focus ${i}`)
  }
  return out
}
const diff = (a: Paint, b: Paint) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).map((k) => `${k}: ${a[k]} != ${b[k]}`)

async function show(page: Page, variant: string, skins: string) {
  // A look leaves the focus and the menu changed: the parts are mounted again.
  await page.evaluate(([v, s]) => {
    const { pair } = window as any
    pair.merge(s === 'both' ? 'zen' : 'both')
    pair.variant(v)
  }, [variant, skins])
  await page.waitForTimeout(50)
  await page.evaluate((s) => (window as any).pair.merge(s), skins)
  await expect(page.locator('#merged')).toHaveText(skins)
  await expect(page.locator('html')).toHaveAttribute('data-ods-variant', variant)
  // Nuxt Icon fetches its icons: one that is not there yet has no mask and no colour.
  await page.waitForFunction(() => [...document.querySelectorAll('.iconify')].every((el) => getComputedStyle(el).maskImage !== 'none'))
  await page.waitForTimeout(150)
}

for (const scheme of ['light', 'dark'] as const) {
  for (const part of PARTS) {
    test(`${scheme} ${part}: ${alone ? `${alone} alone` : 'zen and ink look as each does alone, after any number of switches'}`, async ({ page }) => {
      const messages = collect(page)
      await page.setViewportSize({ width: 1200, height: 1600 })
      await seed(page, { mode: scheme }, scheme)
      await page.goto('/pair', { waitUntil: 'networkidle' })
      // Until the page is mounted, `window.pair` is the element with that id.
      await page.waitForFunction(() => typeof (window as any).pair?.show === 'function')
      await page.evaluate((name) => (window as any).pair.show(name), part)
      await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; caret-color: transparent !important }' })
      const file = (variant: string) => join(reference, test.info().project.name, `${variant}-${scheme}-${part}.json`)
      if (alone) {
        await show(page, alone, alone)
        const paint = await look(page, part)
        expect(Object.keys(paint).length).toBeGreaterThan(part === 'page' ? 30_000 : 500)
        mkdirSync(join(reference, test.info().project.name), { recursive: true })
        writeFileSync(file(alone), JSON.stringify(paint))
        return
      }
      const seen: Record<string, Paint> = {}
      for (const variant of [...VARIANTS, ...VARIANTS]) {
        await show(page, variant, 'both')
        const paint = await look(page, part)
        expect(diff(JSON.parse(readFileSync(file(variant), 'utf8')), paint).slice(0, 20), `${variant}: alone != with the other one`).toEqual([])
        seen[variant] = paint
      }
      expect(diff(seen.zen, seen.ink).length).toBeGreaterThan(20)
      expect(messages).toEqual([])
    })
  }
}
