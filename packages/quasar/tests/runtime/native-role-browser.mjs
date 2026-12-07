import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import Color from 'colorjs.io'
import { VARIANT_SCOPES } from '../../scripts/css-partition.mjs'
import { chromium, mount, settle, paint, roles, root } from './browser-fixture.mjs'

function sameColor(left, right) {
  const a = new Color(left).to('srgb')
  const b = new Color(right).to('srgb')
  // Allow half an 8-bit channel step for CSSOM rounding, not a change in opacity.
  return Math.abs(a.alpha - b.alpha) <= 1e-6 && a.coords.every((value, i) => Math.abs(value - b.coords[i]) <= 0.5 / 255 + 1e-6)
}

const browser = await chromium.launch()
let states = 0
let clears = 0
const failures = []
try {
  for (const layered of [false, true]) {
    for (const mode of ['light', 'dark']) for (const profile of ['base', ...VARIANT_SCOPES]) {
      const name = profile === 'base' ? 'index.css' : `variants/${profile}.css`
      const css = readFileSync(new URL(`dist/css/${layered ? 'layered/' : ''}${name}`, root), 'utf8')
      const page = await mount(browser, css, { layered, mode, profile })
      const context = `${layered ? 'layered' : 'unlayered'}/${mode}/${profile}`
      try {
        const authored = await page.evaluate(() => {
          const check = document.createElement('i')
          check.className = 'bg-red-7'
          document.body.append(check)
          const literal = getComputedStyle(check).backgroundColor
          check.remove()
          const author = document.querySelector('#author')
          const style = getComputedStyle(author)
          return { literal, actual: getComputedStyle(document.querySelector('#literal')).backgroundColor,
            authorForeground: style.color, authorBackground: style.backgroundColor,
            inlineForeground: author.style.color, inlineBackground: author.style.backgroundColor }
        })
        assert.equal(authored.actual, authored.literal, 'literal palette remains native')
        assert.equal(authored.authorForeground, authored.inlineForeground, 'author inline-important foreground wins')
        assert.equal(authored.authorBackground, authored.inlineBackground, 'author inline-important background wins')
        for (const role of roles) {
          const button = page.locator(`#${role}`)
          await page.mouse.move(0, 0); await settle(page)
          const rest = await paint(page, `#${role}`)
          await button.hover(); await settle(page)
          const hover = await paint(page, `#${role}`)
          await page.mouse.down(); await settle(page)
          const pressed = await paint(page, `#${role}`)
          assert.equal(pressed.active, true)
          await page.mouse.up(); await page.mouse.move(0, 0)
          await button.focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab')
          await page.keyboard.down('Space'); await settle(page)
          const keyboard = await paint(page, `#${role}`)
          const keyed = await button.evaluate(el => el === document.activeElement && el.matches(':focus-visible.q-btn--active'))
          await page.keyboard.up('Space')
          if (!keyed) failures.push(`${context}/${role}/keyboard/active-focus: expected focused Quasar hold`)
          states += 4
          for (const [name, sample] of Object.entries({ rest, hover, pressed, keyboard })) {
            if (sample.ratio < 4.5) failures.push(`${context}/${role}/${name}/contrast: ${sample.ratio.toFixed(3)}:1 < 4.5:1`)
          }
          for (const [state, held] of Object.entries({ pressed, keyboard })) {
            if (!sameColor(held.foreground, rest.foreground)) failures.push(`${context}/${role}/${state}/foreground: ${rest.foreground} → ${held.foreground}`)
          }
          // Win maps Quasar's keyboard hold class to the same fill as pointer :active.
          if (profile === 'win' && !sameColor(keyboard.background, pressed.background)) failures.push(`${context}/${role}/keyboard/pointer-fill-parity: ${keyboard.background} vs ${pressed.background}`)
          if (['base', 'win'].includes(profile)) {
            const direction = mode === 'light' ? 1 : -1
            if (direction * (pressed.luminance - hover.luminance) <= 0) failures.push(`${context}/${role}/pressed/paint-direction: expected hold luminance to move past hover`)
          }
        }
        // Quasar's DOM puts the native clear control before a custom append.
        await page.locator('.field input').focus(); await page.keyboard.press('Tab'); await settle(page)
        const clear = page.locator('.field .q-field__focusable-action')
        const focus = await clear.evaluate((el) => {
          const { outline, outlineWidth, outlineStyle, outlineColor } = getComputedStyle(el)
          const layers = []
          for (let node = el; node; node = node.parentElement) layers.push(getComputedStyle(node).backgroundColor)
          return { active: el === document.activeElement, visible: el.matches(':focus-visible'), outline, outlineWidth, outlineStyle, outlineColor, layers, svg: el.querySelector('svg')?.outerHTML }
        })
        clears++
        assert.ok(focus.active && focus.visible)
        assert.ok(focus.svg?.toLowerCase().includes('currentcolor'))
        if (focus.outlineWidth === '0px' || focus.outlineStyle === 'none') failures.push(`${context}/clear/focus-visible/outline: ${focus.outline}`)
        else if (profile === 'base') {
          const canvas = focus.layers.reverse().reduce((surface, css) => {
            const { coords, alpha } = new Color(css).to('srgb')
            return surface.map((channel, i) => coords[i] * alpha + channel * (1 - alpha))
          }, [1, 1, 1])
          const ratio = new Color(focus.outlineColor).contrast(new Color('srgb', canvas), 'WCAG21')
          if (ratio < 3) failures.push(`${context}/clear/focus-visible/contrast: ${ratio.toFixed(3)}:1 < 3:1`)
        }
        for (const key of ['Enter', 'Space']) {
          await page.keyboard.press(key)
          assert.equal(await page.locator('.field input').inputValue(), '')
          await page.evaluate(() => fixture.reset())
          await page.locator('.field input').focus(); await page.keyboard.press('Tab')
        }
        await page.keyboard.press('Tab')
        assert.equal(await page.locator('#append').evaluate((el) => el === document.activeElement), true)
        await page.keyboard.press('Tab')
        assert.equal(await page.locator('#next').evaluate((el) => el === document.activeElement), true)
        // QBtn's important `no-outline` clears the button's own outline, so Glass draws the keyboard ring on its focus helper.
        if (profile === 'glass') {
          const ring = await page.locator('#next > .q-focus-helper').evaluate((el) => {
            const { display, outlineStyle, outlineWidth, outlineColor } = getComputedStyle(el)
            const layers = []
            for (let node = el.parentElement.parentElement; node; node = node.parentElement) layers.push(getComputedStyle(node).backgroundColor)
            return { visible: el.parentElement.matches(':focus-visible'), display, outlineStyle, outlineWidth, outlineColor, layers }
          })
          assert.ok(ring.visible)
          if (ring.display === 'none' || ring.outlineStyle !== 'solid' || parseFloat(ring.outlineWidth) < 2) failures.push(`${context}/next/focus-visible/glass-ring: ${ring.display} ${ring.outlineStyle} ${ring.outlineWidth}`)
          else {
            const canvas = ring.layers.reverse().reduce((surface, css) => {
              const { coords, alpha } = new Color(css).to('srgb')
              return surface.map((channel, i) => coords[i] * alpha + channel * (1 - alpha))
            }, [1, 1, 1])
            const ratio = new Color(ring.outlineColor).contrast(new Color('srgb', canvas), 'WCAG21')
            if (ratio < 3) failures.push(`${context}/next/focus-visible/glass-ring-contrast: ${ratio.toFixed(3)}:1 < 3:1`)
          }
          // QCheckbox, QRadio and QToggle carry `no-outline` on the root, so Glass draws the keyboard ring on `__inner`.
          await page.evaluate(() => {
            const { createApp, h } = Vue
            const { QCheckbox, QRadio, QToggle } = Quasar
            const host = document.createElement('div')
            document.body.append(host)
            createApp({ render: () => h('div', [
              h(QCheckbox, { id: 'glass-check', modelValue: true, label: 'Check' }),
              h(QRadio, { id: 'glass-radio', modelValue: 'a', val: 'a', label: 'Radio' }),
              h(QToggle, { id: 'glass-toggle', modelValue: true, label: 'Toggle' }),
            ]) }).use(Quasar).mount(host)
          })
          for (const id of ['glass-check', 'glass-radio', 'glass-toggle']) {
            await page.locator(`#${id}`).focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab')
            const mark = await page.locator(`#${id} > :is(.q-checkbox__inner, .q-radio__inner, .q-toggle__inner)`).evaluate((el) => {
              const { outlineStyle, outlineWidth } = getComputedStyle(el)
              return { visible: el.parentElement.matches(':focus-visible'), outlineStyle, outlineWidth }
            })
            assert.ok(mark.visible)
            if (mark.outlineStyle !== 'solid' || !(parseFloat(mark.outlineWidth) > 0)) failures.push(`${context}/${id}/focus-visible/glass-ring: ${mark.outlineStyle} ${mark.outlineWidth}`)
          }
        }
      } catch (cause) { failures.push(`${context}: ${cause.message}`) }
      finally { await page.close() }
    }
  }
  console.log(`native role regression: ${states} paint states; ${clears} clear/tab probes; ${failures.length} failures`)
} finally { await browser.close() }
assert.equal(failures.length, 0, failures.join('\n'))
