import { expect, test } from '@playwright/test'
import { VARIANTS } from '../../sandbox-daisyui/tests/cases.mjs'

const PAGES = { react: 'index.html', vue: 'vue.html', svelte: 'svelte.html' }
const SCHEMES = ['light', 'dark']
// Test id -> [property, custom property it must equal], for parts at rest.
const PAINT = {
  'button-default': [['backgroundColor', '--primary'], ['color', '--primary-foreground']],
  'button-secondary': [['backgroundColor', '--secondary'], ['color', '--secondary-foreground']],
  'button-outline': [['color', '--foreground']],
  'button-ghost': [['color', '--foreground']],
  'button-destructive': [['color', '--destructive']],
  'button-link': [['color', '--shadcn-ui-text-color-primary']],
  'badge-default': [['backgroundColor', '--primary'], ['color', '--primary-foreground']],
  'badge-secondary': [['backgroundColor', '--secondary'], ['color', '--secondary-foreground']],
  'badge-outline': [['borderTopColor', '--border'], ['color', '--foreground']],
  'badge-destructive': [['color', '--destructive']],
  input: [['borderTopColor', '--input']],
  'input-invalid': [],
  select: [['borderTopColor', '--input'], ['color', '--muted-foreground']],
  'checkbox-off': [['borderTopColor', '--input']],
  'checkbox-on': [['backgroundColor', '--primary'], ['borderTopColor', '--primary']],
  'switch-off': [],
  'switch-on': [['backgroundColor', '--primary']],
  'tabs-list': [['backgroundColor', '--muted']],
  'tab-active': [['color', '--foreground']],
  'tab-inactive': [],
  card: [['backgroundColor', '--card'], ['color', '--card-foreground']],
  'card-title': [],
  'card-description': [['color', '--muted-foreground']],
  'card-footer': [],
  'table-head': [['color', '--foreground']],
  'table-cell': [],
  'table-row-selected': [['backgroundColor', '--muted']],
  'dialog-trigger': [],
}
// Text at rest that must reach 4.5:1. The inactive tab is shadcn/ui's own `text-foreground/60`.
const TEXT = ['button-default', 'button-secondary', 'button-outline', 'button-ghost', 'button-destructive', 'button-link', 'badge-default',
  'badge-secondary', 'badge-outline', 'badge-destructive', 'input-invalid', 'select', 'tab-active', 'card-title', 'card-description', 'card-footer', 'table-head', 'table-cell']
const FOCUSABLE = ['button-default', 'input', 'select', 'checkbox-off', 'switch-off', 'tab-active']

function installHelpers() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const over = (color, under) => {
    ctx.globalCompositeOperation = 'copy'
    ctx.fillStyle = `rgb(${under.join(',')})`
    ctx.fillRect(0, 0, 1, 1)
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = '#0000'
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)]
  }
  const lum = (rgb) => rgb.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  // What is painted behind an element's content: every background from the root down to it.
  const backdrop = (el) => {
    const chain = []
    for (let node = el; node; node = node.parentElement) chain.unshift(node)
    return chain.reduce((under, node) => over(getComputedStyle(node).backgroundColor, under), [255, 255, 255])
  }
  const value = (name, property = 'backgroundColor') => {
    const el = document.createElement('div')
    el.style.cssText = 'position:absolute;visibility:hidden'
    el.style[property] = `var(${name})`
    document.body.append(el)
    const result = getComputedStyle(el)[property]
    el.remove()
    return result
  }
  // Whether a colour paints as `name` at an opacity, as Tailwind's `ring-ring/50` does.
  const isShare = (color, name, share, under) => {
    const full = over(value(name), under), seen = over(color, under)
    return full.every((v, i) => Math.abs(under[i] + (v - under[i]) * share - seen[i]) <= 2)
  }
  // The colour of the box-shadow layer that draws a ring of this width.
  const ring = (el, width) => getComputedStyle(el).boxShadow.split(/,\s*(?![^(]*\))/).find((layer) => layer.endsWith(` 0px 0px 0px ${width}px`))?.replace(/ 0px 0px 0px \S+$/, '') ?? 'transparent'
  const slot = (id) => document.querySelector(`[data-testid="${id}"]`)
  window.ods = { over, contrast, backdrop, value, isShare, ring, slot }
}

async function open(browser, name, options = {}) {
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL, ...options })
  const page = await context.newPage()
  await page.addInitScript(installHelpers)
  await page.goto(PAGES[name])
  await expect(page.getByTestId('dialog-trigger')).toBeVisible()
  await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important}' })
  return page
}

const openAll = async (browser) => Object.fromEntries(await Promise.all(Object.keys(PAGES).map(async (name) => [name, await open(browser, name)])))

async function setTheme(page, variant, scheme) {
  await page.selectOption('#variant', variant)
  await page.selectOption('#scheme', scheme)
  await expect(page.locator('html')).toHaveAttribute('data-ods-variant', variant)
  await expect(page.locator('html')).toHaveAttribute('data-ods-scheme', scheme)
}

const styles = (page, ids) => page.evaluate((ids) => Object.fromEntries(ids.map((id) => {
  const el = window.ods.slot(id)
  if (!el) return [id, null]
  const { color, backgroundColor, borderTopColor, boxShadow, borderTopLeftRadius, fontFamily } = getComputedStyle(el)
  return [id, { color, backgroundColor, borderTopColor, boxShadow, borderTopLeftRadius, fontFamily, placeholder: el.matches('input') ? getComputedStyle(el, '::placeholder').color : '' }]
})), ids)

for (const variant of VARIANTS) {
  test(`${variant}: the three frameworks paint the same, from the ODS tokens`, async ({ browser }) => {
    const pages = await openAll(browser)
    for (const scheme of SCHEMES) {
      for (const page of Object.values(pages)) await setTheme(page, variant, scheme)
      const react = await styles(pages.react, Object.keys(PAINT))
      expect(Object.entries(react).filter(([, s]) => !s), 'every part is on the React page').toEqual([])
      for (const name of ['vue', 'svelte']) expect(await styles(pages[name], Object.keys(PAINT)), `${name} ${scheme}`).toEqual(react)

      const failures = await pages.react.evaluate(([paint, text, scheme]) => {
        const { over, contrast, backdrop, value, isShare, ring, slot } = window.ods
        const out = []
        for (const [id, wanted] of Object.entries(paint)) {
          for (const [property, name] of wanted) {
            const actual = getComputedStyle(slot(id))[property]
            if (actual !== value(name)) out.push(`${id} ${property} ${actual} is not ${name} ${value(name)}`)
          }
        }
        for (const [name, token] of [['--primary', '--ods-color-primary'], ['--background', '--ods-surface-0'], ['--ring', '--ods-stroke-focus']]) {
          if (value(name) !== value(token)) out.push(`${name} is not ${token}`)
        }
        const page = getComputedStyle(document.body)
        if (page.backgroundColor !== value('--ods-surface-0')) out.push('the page is not --ods-surface-0')
        if (page.fontFamily !== value('--ods-font-family', 'fontFamily')) out.push(`font ${page.fontFamily}`)
        for (const id of text) {
          const under = backdrop(slot(id))
          const ratio = contrast(over(getComputedStyle(slot(id)).color, under), under)
          if (ratio < 4.5) out.push(`${id} text ${ratio.toFixed(2)}`)
        }
        const field = backdrop(slot('input'))
        const placeholder = contrast(over(getComputedStyle(slot('input'), '::placeholder').color, field), field)
        if (placeholder < 4.5) out.push(`placeholder ${placeholder.toFixed(2)}`)
        const invalid = slot('input-invalid'), around = backdrop(invalid.parentElement), dark = scheme === 'dark'
        if (!isShare(getComputedStyle(invalid).borderTopColor, '--destructive', dark ? 0.5 : 1, around)) out.push('the invalid border is not --destructive')
        if (!isShare(ring(invalid, 3), '--destructive', dark ? 0.4 : 0.2, around)) out.push('the invalid ring is not --destructive')
        const track = backdrop(slot('switch-on')), thumb = getComputedStyle(slot('switch-on').querySelector('[data-slot=switch-thumb]')).backgroundColor
        if (contrast(over(thumb, track), track) < 3) out.push(`switch thumb ${contrast(over(thumb, track), track).toFixed(2)}`)
        // `dark:bg-input/30` paints fields in dark only.
        const filled = getComputedStyle(slot('input')).backgroundColor !== 'rgba(0, 0, 0, 0)'
        if (filled !== (scheme === 'dark')) out.push(`dark: utilities in ${scheme}: field fill ${filled}`)
        return out
      }, [PAINT, TEXT, scheme])
      expect(failures, `${variant} ${scheme}`).toEqual([])
    }
    for (const page of Object.values(pages)) await page.context().close()
  })

  test(`${variant}: keyboard focus draws the ODS ring in the three frameworks`, async ({ browser }) => {
    for (const name of Object.keys(PAGES)) {
      const page = await open(browser, name)
      for (const scheme of SCHEMES) {
        await setTheme(page, variant, scheme)
        await page.locator('#scheme').focus()
        const seen = {}
        for (let i = 0; i < 40 && Object.keys(seen).length < FOCUSABLE.length; i++) {
          await page.keyboard.press('Tab')
          const hit = await page.evaluate(() => {
            const el = document.activeElement
            const { over, contrast, backdrop, value, isShare, ring } = window.ods
            const { borderTopColor, outlineColor, outlineStyle } = getComputedStyle(el)
            const under = backdrop(el.parentElement)
            // In dark, shadcn/ui keeps the input colour on the active tab's border and draws its outline instead.
            const edge = [borderTopColor, outlineStyle === 'none' ? '' : outlineColor].find((color) => color === value('--ring'))
            // The opaque edge carries the 3:1; the ring around it is at half opacity.
            return { id: el.dataset.testid, visible: el.matches(':focus-visible'), ratio: edge ? contrast(over(edge, under), under) : 0, halo: isShare(ring(el, 3), '--ring', 0.5, under) }
          })
          if (FOCUSABLE.includes(hit.id)) seen[hit.id] ??= hit
        }
        expect(Object.keys(seen).sort(), `${name} ${scheme}: reached by keyboard`).toEqual([...FOCUSABLE].sort())
        for (const [id, hit] of Object.entries(seen)) {
          expect.soft(hit, `${name} ${scheme} ${id}`).toMatchObject({ visible: true, halo: true })
          expect.soft(hit.ratio, `${name} ${scheme} ${id} edge contrast`).toBeGreaterThanOrEqual(3)
        }
      }
      await page.context().close()
    }
  })

  test(`${variant}: popups are bridged outside the app root`, async ({ browser }) => {
    const seen = {}
    for (const name of Object.keys(PAGES)) {
      const page = await open(browser, name)
      for (const scheme of SCHEMES) {
        await setTheme(page, variant, scheme)
        await page.getByTestId('select').focus()
        await page.keyboard.press('Enter')
        const option = page.getByRole('option', { name: 'Apple' })
        await expect(option).toBeVisible()
        await option.hover()
        const list = await page.evaluate(() => {
          const { value, contrast, over, backdrop, isShare, ring } = window.ods
          const content = document.querySelector('[data-slot=select-content]'), item = document.querySelector('[data-slot=select-item]')
          const paint = getComputedStyle(content), under = backdrop(content)
          return { outside: !document.getElementById('app').contains(content), fill: paint.backgroundColor === value('--popover'), text: paint.color === value('--popover-foreground'), ring: isShare(ring(content, 1), '--foreground', 0.1, backdrop(document.body)),
            highlight: getComputedStyle(item).backgroundColor === value('--accent'), shows: contrast(over(getComputedStyle(item).backgroundColor, under), under) >= 1.05, shadow: paint.boxShadow }
        })
        expect(list, `${name} ${scheme} select`).toMatchObject({ outside: true, fill: true, text: true, ring: true, highlight: true, shows: true })
        await page.keyboard.press('Escape')
        await expect(option).toBeHidden()
        await expect(page.getByTestId('select')).toBeFocused()

        await page.getByTestId('dialog-trigger').click()
        await expect(page.getByRole('dialog')).toBeVisible()
        const dialog = await page.evaluate(() => {
          const { value, backdrop, isShare, ring } = window.ods
          const content = document.querySelector('[data-slot=dialog-content]'), paint = getComputedStyle(content)
          return { outside: !document.getElementById('app').contains(content), fill: paint.backgroundColor === value('--popover'), text: paint.color === value('--popover-foreground'), ring: isShare(ring(content, 1), '--foreground', 0.1, backdrop(document.body)),
            description: getComputedStyle(document.querySelector('[data-slot=dialog-description]')).color === value('--muted-foreground'), shadow: paint.boxShadow }
        })
        expect(dialog, `${name} ${scheme} dialog`).toMatchObject({ outside: true, fill: true, text: true, ring: true, description: true })
        await page.keyboard.press('Escape')
        await expect(page.getByRole('dialog')).toBeHidden()
        await expect(page.getByTestId('dialog-trigger')).toBeFocused()
        ;(seen[scheme] ??= {})[name] = { list: list.shadow, dialog: dialog.shadow }
      }
      await page.context().close()
    }
    for (const scheme of SCHEMES) for (const name of ['vue', 'svelte']) expect(seen[scheme][name], `${name} ${scheme}`).toEqual(seen[scheme].react)
  })
}

test('dark: follows the ODS scheme, not the system preference', async ({ browser }) => {
  for (const name of Object.keys(PAGES)) {
    for (const [colorScheme, scheme] of [['dark', 'light'], ['light', 'dark']]) {
      const page = await open(browser, name, { colorScheme })
      await setTheme(page, 'default', scheme)
      const { input } = await styles(page, ['input'])
      expect(input.backgroundColor === 'rgba(0, 0, 0, 0)', `${name}: ODS ${scheme}, system ${colorScheme}`).toBe(scheme === 'light')
      await page.context().close()
    }
  }
})
