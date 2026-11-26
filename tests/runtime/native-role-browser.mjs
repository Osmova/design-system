import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { VARIANT_SCOPES } from '../../scripts/css-partition.mjs'
import { chromium, mount, settle, paint, roles, root } from './browser-fixture.mjs'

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
          await button.focus(); await page.keyboard.down('Space'); await settle(page)
          const keyboard = await paint(page, `#${role}`)
          await page.keyboard.up('Space')
          states += 4
          for (const [name, sample] of Object.entries({ rest, hover, pressed, keyboard })) {
            if (sample.ratio < 4.5) failures.push(`${context}/${role}/${name}: contrast ${sample.ratio.toFixed(3)}:1 < 4.5:1`)
          }
          if (pressed.foreground !== rest.foreground) failures.push(`${context}/${role}: foreground flips while held`)
          if (keyboard.background !== pressed.background) failures.push(`${context}/${role}: keyboard pressed fill differs`)
          if (['base', 'win'].includes(profile)) {
            const direction = mode === 'light' ? 1 : -1
            if (direction * (pressed.luminance - hover.luminance) <= 0) failures.push(`${context}/${role}: pressed paint direction`)
          }
        }
        // Quasar's DOM puts the native clear control before a custom append.
        await page.locator('.field input').focus(); await page.keyboard.press('Tab'); await settle(page)
        const clear = page.locator('.field .q-field__focusable-action')
        const focus = await clear.evaluate((el) => ({ active: el === document.activeElement, visible: el.matches(':focus-visible'), outline: getComputedStyle(el).outline, width: getComputedStyle(el).outlineWidth, svg: el.querySelector('svg')?.outerHTML }))
        clears++
        assert.ok(focus.active && focus.visible)
        assert.ok(focus.svg?.toLowerCase().includes('currentcolor'))
        assert.notEqual(focus.width, '0px')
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
      } catch (cause) { failures.push(`${context}: ${cause.message}`) }
      finally { await page.close() }
    }
  }
  console.log(`native role regression: ${states} paint states; ${clears} clear/tab probes; ${failures.length} failures`)
} finally { await browser.close() }
assert.equal(failures.length, 0, failures.join('\n'))
