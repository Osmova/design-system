import { expect, test } from '@playwright/test'
import { VARIANTS } from '../../sandbox-daisyui/tests/cases.mjs'

const PAGES = { radix: 'index.html', 'base-ui': 'base-ui.html', reka: 'reka.html' }
const NAMES = Object.keys(PAGES)
const SCHEMES = ['light', 'dark']
// Test id -> [property, token it must equal], for parts at rest.
const PAINT = {
  'button-primary': [['backgroundColor', '--ods-color-primary'], ['color', '--ods-text-on-primary']],
  'button-outline': [['borderTopColor', '--ods-stroke-strong'], ['color', '--ods-text']],
  'button-disabled': [['backgroundColor', '--ods-color-primary']],
  label: [['color', '--ods-text']],
  input: [['borderTopColor', '--ods-stroke-strong'], ['backgroundColor', '--ods-surface-0']],
  'input-invalid': [['borderTopColor', '--ods-stroke-error']],
  'input-disabled': [['borderTopColor', '--ods-stroke-strong']],
  error: [['color', '--ods-fg-negative']],
  select: [['borderTopColor', '--ods-stroke-strong'], ['color', '--ods-text']],
  'checkbox-off': [['borderTopColor', '--ods-stroke-strong'], ['backgroundColor', '--ods-surface-0']],
  'checkbox-on': [['backgroundColor', '--ods-color-primary'], ['color', '--ods-text-on-primary']],
  'checkbox-disabled': [['borderTopColor', '--ods-stroke-strong']],
  'switch-off': [['borderTopColor', '--ods-stroke-strong'], ['backgroundColor', '--ods-surface-0']],
  'switch-on': [['backgroundColor', '--ods-color-primary']],
  'switch-disabled': [['borderTopColor', '--ods-stroke-strong']],
  'tab-active': [['borderBottomColor', '--ods-fg-primary'], ['color', '--ods-text-strong']],
  'tab-inactive': [['color', '--ods-text-muted']],
  'tab-disabled': [['color', '--ods-text-muted']],
  menu: [['borderTopColor', '--ods-stroke-strong']],
  popover: [['borderTopColor', '--ods-stroke-strong']],
  dialog: [['backgroundColor', '--ods-color-primary']],
}
const TEXT = ['button-primary', 'button-outline', 'label', 'input', 'input-invalid', 'error', 'select', 'tab-active', 'tab-inactive', 'menu', 'popover', 'dialog']
const EDGES = ['button-outline', 'input', 'input-invalid', 'select', 'checkbox-off', 'checkbox-on', 'switch-off', 'switch-on', 'menu', 'popover']
const DISABLED = ['button-disabled', 'input-disabled', 'checkbox-disabled', 'switch-disabled', 'tab-disabled']
const TAB_ORDER = ['button-primary', 'button-outline', 'input', 'input-invalid', 'select', 'checkbox-off', 'checkbox-on', 'switch-off', 'switch-on', 'tab-active', 'menu', 'popover', 'dialog']

function installHelpers() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const over = (color, under) => {
    ctx.fillStyle = `rgb(${under.join(',')})`
    ctx.fillRect(0, 0, 1, 1)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)]
  }
  const lum = (rgb) => rgb.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
  // What is painted behind an element's content: every background from the root down to it.
  const backdrop = (el) => {
    const chain = []
    for (let node = el; node; node = node.parentElement) chain.unshift(node)
    return chain.reduce((under, node) => over(getComputedStyle(node).backgroundColor, under), [255, 255, 255])
  }
  const contrast = (color, under) => { const [x, y] = [lum(over(color, under)), lum(under)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  const value = (name, property = 'backgroundColor') => {
    const el = document.createElement('div')
    el.style.cssText = 'position:absolute;visibility:hidden'
    el.style[property] = `var(${name})`
    document.body.append(el)
    const result = getComputedStyle(el)[property]
    el.remove()
    return result
  }
  const slot = (id) => document.querySelector(`[data-testid="${id}"]`)
  window.ods = { contrast, backdrop, value, slot }
}

const STILL = '*,*::before,*::after{transition:none!important;animation:none!important}'

async function open(browser, name, { still = true, ...options } = {}) {
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL, ...options })
  const page = await context.newPage()
  const errors = []
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) errors.push(message.text()) })
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.addInitScript(installHelpers)
  await page.goto(PAGES[name])
  await expect(page.getByTestId('dialog')).toBeVisible()
  if (still) await page.addStyleTag({ content: STILL })
  return { page, close: async () => { await context.close(); expect(errors, `${name} console`).toEqual([]) } }
}

async function setTheme(page, variant, scheme) {
  await page.selectOption('#variant', variant)
  await page.selectOption('#scheme', scheme)
  await expect(page.locator('html')).toHaveAttribute('data-ods-variant', variant)
  await expect(page.locator('html')).toHaveAttribute('data-ods-scheme', scheme)
}

const styles = (page, ids) => page.evaluate((ids) => Object.fromEntries(ids.map((id) => {
  const el = window.ods.slot(id)
  if (!el) return [id, null]
  const { color, backgroundColor, borderTopColor, borderBottomColor, boxShadow, borderTopLeftRadius, fontFamily, fontSize, opacity, height } = getComputedStyle(el)
  const thumb = el.role === 'switch' && getComputedStyle(el.firstElementChild).backgroundColor
  return [id, { color, backgroundColor, borderTopColor, borderBottomColor, boxShadow, borderTopLeftRadius, fontFamily, fontSize, opacity, height, thumb }]
})), ids)

const outlineOf = (page) => page.evaluate(() => {
  const el = document.activeElement, { outlineColor, outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(el)
  // A negative offset draws the outline over the element itself.
  const under = window.ods.backdrop(parseFloat(outlineOffset) < 0 ? el : el.parentElement)
  return {
    id: el.dataset.testid, text: el.textContent, ratio: window.ods.contrast(outlineColor, under),
    drawn: outlineStyle === 'solid' && parseFloat(outlineWidth) >= 2 && outlineColor === window.ods.value('--ods-stroke-focus'),
  }
})

for (const variant of VARIANTS) {
  test(`${variant}: the three libraries paint the same readable parts`, async ({ browser }) => {
    const seen = {}
    for (const name of NAMES) {
      const { page, close } = await open(browser, name)
      for (const scheme of SCHEMES) {
        await setTheme(page, variant, scheme)
        const parts = await styles(page, Object.keys(PAINT))
        expect(Object.keys(parts).filter((id) => !parts[id]), `${name}: missing parts`).toEqual([])
        if (seen[scheme]) expect(parts, `${name} ${scheme}`).toEqual(seen[scheme])
        seen[scheme] ??= parts

        const failures = await page.evaluate(([paint, text, edges]) => {
          const { contrast, backdrop, value, slot } = window.ods
          const out = []
          const least = (label, color, under, minimum) => { const ratio = contrast(color, under); if (!(ratio >= minimum)) out.push(`${label} ${ratio.toFixed(2)}`) }
          for (const [id, wanted] of Object.entries(paint)) for (const [property, token] of wanted) {
            const actual = getComputedStyle(slot(id))[property]
            if (actual !== value(token)) out.push(`${id} ${property} ${actual} is not ${token} ${value(token)}`)
          }
          if (getComputedStyle(document.body).backgroundColor !== value('--ods-surface-0')) out.push('the page is not --ods-surface-0')
          if (getComputedStyle(slot('button-primary')).fontFamily !== value('--ods-font-family', 'fontFamily')) out.push('the font is not --ods-font-family')
          for (const id of text) least(`${id} text`, getComputedStyle(slot(id)).color, backdrop(slot(id)), 4.5)
          least('placeholder', getComputedStyle(slot('input'), '::placeholder').color, backdrop(slot('input')), 4.5)
          for (const id of edges) least(`${id} edge`, getComputedStyle(slot(id)).borderTopColor, backdrop(slot(id).parentElement), 3)
          least('active tab line', getComputedStyle(slot('tab-active')).borderBottomColor, backdrop(slot('tab-active').parentElement), 3)
          const mark = slot('checkbox-on').firstElementChild
          if (mark.textContent !== '✓') out.push('no check mark')
          least('check mark', getComputedStyle(mark).color, backdrop(mark), 3)
          for (const id of ['switch-off', 'switch-on']) least(`${id} thumb`, getComputedStyle(slot(id).firstElementChild).backgroundColor, backdrop(slot(id)), 3)
          return out
        }, [PAINT, TEXT, EDGES])
        expect(failures, `${name} ${scheme}`).toEqual([])

        for (const [id, token] of [['button-primary', '--ods-color-primary-hover'], ['button-outline', '--ods-surface-2']]) {
          await page.getByTestId(id).hover()
          const hovered = await page.evaluate(([id, token]) => {
            const { contrast, backdrop, value, slot } = window.ods, paint = getComputedStyle(slot(id))
            return { token: paint.backgroundColor === value(token), ratio: contrast(paint.color, backdrop(slot(id))) }
          }, [id, token])
          expect(hovered.token, `${name} ${scheme} ${id} hover`).toBe(true)
          expect(hovered.ratio, `${name} ${scheme} ${id} hover text`).toBeGreaterThanOrEqual(4.5)
        }

        await page.locator('#scheme').focus()
        for (const id of TAB_ORDER) {
          await page.keyboard.press('Tab')
          const hit = await outlineOf(page)
          expect(hit, `${name} ${scheme} focus`).toMatchObject({ id, drawn: true })
          expect(hit.ratio, `${name} ${scheme} ${id} focus`).toBeGreaterThanOrEqual(3)
          // The focusable panel after the tabs has no test id.
          if (id === 'tab-active') {
            await page.keyboard.press('Tab')
            expect(await outlineOf(page), `${name} ${scheme} panel focus`).toMatchObject({ text: 'First panel', drawn: true })
          }
        }
      }
      await close()
    }
  })

  test(`${variant}: popups in portals are themed`, async ({ browser }) => {
    const seen = {}
    for (const name of NAMES) {
      const { page, close } = await open(browser, name)
      for (const scheme of SCHEMES) {
        await setTheme(page, variant, scheme)
        const paints = {}
        for (const id of ['select', 'menu', 'popover', 'dialog']) {
          const label = `${name} ${scheme} ${id}`
          await page.getByTestId(id).focus()
          await page.keyboard.press('Enter')
          const popup = page.getByTestId(`${id}-popup`)
          await expect(popup, label).toBeVisible()
          if (id === 'select' || id === 'menu') {
            const item = popup.getByRole(id === 'select' ? 'option' : 'menuitem').nth(1)
            await expect(async () => {
              if (!(await item.evaluate((el) => el.matches('[data-highlighted]')))) await page.keyboard.press('ArrowDown')
              await expect(item).toHaveAttribute('data-highlighted', '', { timeout: 200 })
            }, label).toPass({ timeout: 5000 })
            await expect(item).toBeFocused()
            const hit = await outlineOf(page)
            expect(hit.drawn, `${label} highlight`).toBe(true)
            expect(hit.ratio, `${label} highlight`).toBeGreaterThanOrEqual(3)
          }
          const paint = await popup.evaluate((el) => {
            const { contrast, backdrop, value, slot } = window.ods, own = getComputedStyle(el), items = [...el.querySelectorAll('[role=option], [role=menuitem], [data-testid]')]
            const { color, backgroundColor, borderTopColor, boxShadow, borderTopLeftRadius } = own
            return {
              outside: !document.getElementById('app').contains(el),
              tokens: backgroundColor === value('--ods-bg-flyout') && color === value('--ods-text') && borderTopColor === value('--ods-border'),
              weak: [el, ...items].filter((node) => !node.matches('[data-disabled]') && contrast(getComputedStyle(node).color, backdrop(node)) < 4.5).map((node) => node.textContent),
              paint: { color, backgroundColor, borderTopColor, boxShadow, borderTopLeftRadius, items: items.map((node) => [getComputedStyle(node).color, getComputedStyle(node).backgroundColor, getComputedStyle(node).opacity]) },
              scrim: slot('scrim') && getComputedStyle(slot('scrim')).backgroundColor === value('--ods-bg-overlay'),
            }
          })
          expect(paint, label).toMatchObject({ outside: true, tokens: true, weak: [], scrim: id === 'dialog' ? true : null })
          paints[id] = paint.paint
          if (id === 'dialog') {
            await expect(page.getByTestId('dialog-close')).toBeFocused()
            const hit = await outlineOf(page)
            expect(hit, label).toMatchObject({ id: 'dialog-close', drawn: true })
            expect(hit.ratio, `${label} focus`).toBeGreaterThanOrEqual(3)
            const edge = await page.evaluate(() => { const { contrast, backdrop, slot } = window.ods; return contrast(getComputedStyle(slot('dialog-close')).borderTopColor, backdrop(slot('dialog-popup'))) })
            expect(edge, `${label} button edge`).toBeGreaterThanOrEqual(3)
          }
          await page.keyboard.press('Escape')
          await expect(popup, label).toBeHidden()
          await expect(page.getByTestId(id), label).toBeFocused()
        }
        if (seen[scheme]) expect(paints, `${name} ${scheme}`).toEqual(seen[scheme])
        seen[scheme] ??= paints
      }
      await close()
    }
  })
}

for (const name of NAMES) {
  test(`${name}: works from the keyboard and with labels`, async ({ browser }) => {
    const { page, close } = await open(browser, name)
    for (const [role, label, before] of [['checkbox', 'News', false], ['checkbox', 'Offers', true], ['switch', 'Wifi', false], ['switch', 'Sound', true]]) {
      const control = page.getByRole(role, { name: label, exact: true })
      await expect(control).toBeChecked({ checked: before })
      await control.press('Space')
      await expect(control).toBeChecked({ checked: !before })
      await page.locator('label', { hasText: label }).click()
      await expect(control).toBeChecked({ checked: before })
    }
    await page.getByText('Name', { exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused()
    const invalid = page.getByRole('textbox', { name: 'Email' })
    await expect(invalid).toHaveAttribute('aria-invalid', 'true')
    await expect(invalid).toHaveAccessibleDescription('Enter a valid email address')

    await page.getByRole('tab', { name: 'One' }).focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('tabpanel', { name: 'Two' })).toHaveText('Second panel')

    await page.getByRole('combobox', { name: 'Fruit' }).press('Enter')
    await expect(page.getByRole('option', { name: 'Apple' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('option', { name: 'Pear' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('select')).toContainText('Pear')

    const actions = page.getByRole('button', { name: 'Actions' })
    await actions.press('Enter')
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toBeHidden()
    await expect(actions).toBeFocused()

    await page.getByRole('button', { name: 'Delete' }).press('Enter')
    await expect(page.getByRole('dialog', { name: 'Delete this file?' })).toHaveAccessibleDescription('You cannot undo this.')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toBeHidden()

    const disabled = await styles(page, DISABLED)
    expect(Object.fromEntries(DISABLED.map((id) => [id, disabled[id].opacity]))).toEqual(Object.fromEntries(DISABLED.map((id) => [id, '0.5'])))
    await page.locator('label', { hasText: 'Alerts' }).click({ force: true })
    await expect(page.getByTestId('checkbox-disabled')).not.toBeChecked()
    await page.getByTestId('tab-disabled').click({ force: true })
    await expect(page.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true')
    await close()
  })

  test(`${name}: fits 320 and 390 px`, async ({ browser }) => {
    for (const width of [320, 390]) {
      const { page, close } = await open(browser, name, { viewport: { width, height: 700 } })
      const check = async (label) => expect(await page.evaluate(() => {
        const wide = [...document.querySelectorAll('body *')].filter((el) => { const box = el.getBoundingClientRect(); return box.width && (box.right > innerWidth + 0.5 || box.left < -0.5) })
        return { scroll: document.documentElement.scrollWidth - innerWidth > 0, wide: wide.map((el) => el.dataset.testid ?? el.tagName) }
      }), `${width} ${label}`).toEqual({ scroll: false, wide: [] })
      for (const variant of VARIANTS) {
        await setTheme(page, variant, 'light')
        await check(variant)
        for (const id of ['select', 'menu', 'popover', 'dialog']) {
          await page.getByTestId(id).focus()
          await page.keyboard.press('Enter')
          await expect(page.getByTestId(`${id}-popup`)).toBeVisible()
          await check(`${variant} ${id}`)
          await page.keyboard.press('Escape')
          await expect(page.getByTestId(`${id}-popup`)).toBeHidden()
          await expect(page.getByTestId(id)).toBeFocused()
        }
      }
      await close()
    }
  })

  test(`${name}: switch thumbs stay in the track in both directions`, async ({ browser }) => {
    const { page, close } = await open(browser, name)
    for (const dir of ['ltr', 'rtl']) {
      const gaps = await page.evaluate((dir) => {
        document.documentElement.dir = dir
        return Object.fromEntries(['switch-off', 'switch-on'].map((id) => {
          const track = window.ods.slot(id), [outer, inner] = [track, track.firstElementChild].map((el) => el.getBoundingClientRect())
          const [left, right] = [inner.left - outer.left, outer.right - inner.right].map(Math.round)
          return [id, dir === 'ltr' ? { start: left, end: right } : { start: right, end: left }]
        }))
      }, dir)
      expect(gaps, `${name} ${dir}`).toEqual({ 'switch-off': { start: 4, end: 20 }, 'switch-on': { start: 20, end: 4 } })
    }
    await close()
  })

  test(`${name}: the selected tab stands out in forced colours`, async ({ browser }) => {
    const { page, close } = await open(browser, name, { forcedColors: 'active' })
    const lines = await page.evaluate(() => Object.fromEntries(['tab-active', 'tab-inactive', 'tab-disabled'].map((id) => {
      const tab = window.ods.slot(id)
      return [id, window.ods.contrast(getComputedStyle(tab).borderBottomColor, window.ods.backdrop(tab.parentElement))]
    })))
    expect(lines['tab-active']).toBeGreaterThanOrEqual(3)
    expect([lines['tab-inactive'], lines['tab-disabled']]).toEqual([1, 1])
    await close()
  })

  test(`${name}: no motion under reduced motion, state kept in forced colours`, async ({ browser }) => {
    const moving = (page) => page.evaluate(() => [...document.querySelectorAll('[data-testid], [role=switch] > *')].filter((el) => { const s = getComputedStyle(el); return (s.transitionProperty !== 'none' && s.transitionDuration !== '0s') || s.animationName !== 'none' }).length)
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const { page, close } = await open(browser, name, { still: false, reducedMotion })
      const least = reducedMotion === 'reduce' ? 0 : 1
      expect(Math.min(await moving(page), 1), reducedMotion).toBe(least)
      await page.getByTestId('dialog').click()
      await expect(page.getByTestId('dialog-popup')).toBeVisible()
      expect(Math.min(await moving(page), 1), `${reducedMotion} dialog`).toBe(least)
      await close()
    }
    const { page, close } = await open(browser, name, { forcedColors: 'active' })
    const thumb = await page.evaluate(() => { const { contrast, backdrop, slot } = window.ods; return contrast(getComputedStyle(slot('switch-on').firstElementChild).backgroundColor, backdrop(slot('switch-on'))) })
    expect(thumb).toBeGreaterThanOrEqual(3)
    await close()
  })
}
