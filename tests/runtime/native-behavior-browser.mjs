import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { qdsIconSet } from '../../dist/icons/quasar-icon-set.js'
import { VARIANT_SCOPES } from '../../scripts/css-partition.mjs'
import { chromium, root } from './browser-fixture.mjs'

const require = createRequire(import.meta.url)
const assets = {
  vue: readFileSync(require.resolve('vue/dist/vue.global.prod.js'), 'utf8'),
  quasar: readFileSync(require.resolve('quasar/dist/quasar.umd.prod.js'), 'utf8'),
  css: readFileSync(require.resolve('quasar/dist/quasar.prod.css'), 'utf8'),
}
const iconData = JSON.parse(JSON.stringify(qdsIconSet))
assert.deepEqual(iconData, qdsIconSet, 'compiled QDS icon set must be losslessly JSON serializable')
const fixture = `body { margin: 24px; } #app { width: 600px; display: grid; gap: 24px; }
  #tabs { width: 250px; } #vertical { width: 180px; height: 160px; }
  *, *::before, *::after { transition: none !important; animation: none !important; }`

async function mount(browser, css, { layered, mode, profile }) {
  const page = await browser.newPage({ viewport: { width: 900, height: 1000 }, reducedMotion: 'reduce' })
  const profileClass = profile === 'base' ? '' : `qds-variant-${profile}`
  const native = layered ? `@layer qds-important, quasar, qds; @layer quasar {${assets.css}}` : assets.css
  await page.setContent(`<style>${native}</style><style>${css}</style><style>${fixture}</style><body class="qds-ui qds-theme-${mode} ${profileClass}"><div id="app"></div></body>`)
  await page.addScriptTag({ content: assets.vue })
  await page.addScriptTag({ content: assets.quasar })
  await page.evaluate(({ icons, mode }) => {
    const { createApp, h, reactive, nextTick } = Vue
    const { QBtn, QBtnDropdown, QInput, QIcon, QTabs, QTab, QMenu, QList, QItem, QItemSection, QSeparator } = Quasar
    const icon = icons.fab.icon
    const state = reactive({ value: 'native', loading: false, disabled: false, readonly: false, error: false, tab: 'a', vertical: 'a', menu: false })
    let app
    const tabs = (vertical = false) => h(QTabs, {
      id: vertical ? 'vertical' : 'tabs', modelValue: vertical ? state.vertical : state.tab,
      'onUpdate:modelValue': (value) => { state[vertical ? 'vertical' : 'tab'] = value },
      vertical, outsideArrows: true, mobileArrows: true, breakpoint: 0,
    }, () => ['a', 'b', 'c', 'd', 'e'].map((name) => h(QTab, { name, label: `Native ${name}`, disable: name === 'e' })))
    app = createApp({ setup: () => () => [
      h('div', { style: 'display:flex;gap:24px' }, [
        h(QBtn, { id: 'button', label: 'Action', icon, loading: state.loading, disable: state.disabled }),
        h(QBtnDropdown, { id: 'dropdown', label: 'Options', contentClass: 'qds-fixture-portal' }, () => h('div', 'Native dropdown')),
      ]),
      h(QInput, { id: 'native-input', class: 'field-fixture', modelValue: state.value, 'onUpdate:modelValue': (v) => { state.value = v },
        label: 'Independent label', outlined: true, clearable: true, counter: true, maxlength: 20, hint: 'Native help',
        disable: state.disabled, readonly: state.readonly, error: state.error, errorMessage: 'Native error',
      }, { prepend: () => h(QIcon, { name: icon }), append: () => h(QIcon, { name: icon }) }),
      tabs(), tabs(true),
      h(QBtn, { id: 'menu-anchor', label: 'Open menu', onClick: () => { state.menu = true } }, () => h(QMenu, {
        id: 'portal-menu', class: 'qds-fixture-portal', noParentEvent: true, modelValue: state.menu, 'onUpdate:modelValue': (v) => { state.menu = v }, transitionDuration: 0,
      }, () => h(QList, {}, () => [
        h(QItem, { id: 'menu-item', clickable: true }, () => h(QItemSection, {}, () => 'Native item')),
        h(QSeparator, { id: 'menu-separator' }),
        h(QItem, { id: 'menu-disabled', clickable: true, disable: true }, () => h(QItemSection, {}, () => 'Disabled item')),
      ]))),
    ] })
    app.use(Quasar, { iconSet: icons, config: { dark: mode === 'dark' } })
    app.mount('#app')
    window.fixture = { state, async set(values) { Object.assign(state, values); await nextTick() }, dispose: () => app.unmount() }
  }, { icons: iconData, mode })
  await settle(page, 'mount')
  return page
}

async function settle(page, state, timeoutMs = 5000) {
  // Wait for the native tab indicator transform to settle.
  return page.evaluate(({ state, timeoutMs }) => new Promise((resolve, reject) => {
    let previous, stableFrames = 0, frame, last
    const timer = setTimeout(() => {
      cancelAnimationFrame(frame)
      reject(new Error(`${state}: native indicator settlement timed out after ${timeoutMs}ms; ${JSON.stringify(last)}`))
    }, timeoutMs)
    const poll = () => {
      const active = [...document.querySelectorAll('.q-tab--active .q-tab__indicator')]
      const indicators = active.map((el) => {
        const rect = el.getBoundingClientRect()
        return {
          root: el.closest('.q-tabs').id, label: el.closest('.q-tab').querySelector('.q-tab__label')?.textContent,
          inlineTransform: el.style.transform, transform: getComputedStyle(el).transform,
          rect: [rect.x, rect.y, rect.width, rect.height],
          animations: el.getAnimations().map((animation) => animation.playState),
        }
      })
      const selected = ['tabs', 'vertical'].every((root) => indicators.some((entry) =>
        entry.root === root && entry.label === `Native ${fixture.state[root === 'tabs' ? 'tab' : 'vertical']}`))
      const endpoint = indicators.length === 2 && selected && indicators.every((entry) =>
        ['', 'none'].includes(entry.inlineTransform) &&
        entry.animations.every((playState) => ['finished', 'idle'].includes(playState)))
      last = { visibility: document.visibilityState, endpoint, indicators }
      const key = JSON.stringify(indicators)
      stableFrames = endpoint && key === previous ? stableFrames + 1 : 0
      previous = key
      if (stableFrames >= 3) {
        clearTimeout(timer)
        resolve(last)
      } else frame = requestAnimationFrame(poll)
    }
    document.fonts.ready.then(() => { frame = requestAnimationFrame(() => { frame = requestAnimationFrame(poll) }) })
  }), { state, timeoutMs })
}

async function assertNativeIcons(page, state) {
  const actual = await page.evaluate(() => {
    const read = (element) => element ? {
      text: element.textContent.trim(), classes: element.className,
      font: getComputedStyle(element).fontFamily,
      viewBox: element.querySelector(':scope > svg')?.getAttribute('viewBox'),
      paths: [...element.querySelectorAll(':scope > svg > path')].map((path) => path.getAttribute('d')),
    } : null
    return {
      all: [...document.querySelectorAll('.q-icon')].map(read),
      specific: Object.fromEntries(Object.entries({
        button: '#button .q-btn__content > .q-icon',
        clear: '.field-fixture .q-field__focusable-action',
        dropdown: '#dropdown .q-btn-dropdown__arrow',
        left: '#tabs .q-tabs__arrow--left', right: '#tabs .q-tabs__arrow--right',
        up: '#vertical .q-tabs__arrow--left', down: '#vertical .q-tabs__arrow--right',
      }).map(([name, selector]) => [name, read(document.querySelector(selector))])),
      field: [...document.querySelectorAll('.field-fixture .q-icon')].map(read),
    }
  })
  assert.ok(actual.all.length > 0, `${state}: native icons must be mounted`)
  for (const icon of actual.all) {
    assert.equal(icon.text, '', `${state}: no icon-name ligature text`)
    assert.doesNotMatch(`${icon.classes} ${icon.font}`, /material[- ]?(?:icons|symbols)|chevron_|keyboard_arrow_|\bcancel\b/i, `${state}: no Material icon family/fallback`)
    assert.ok(icon.viewBox && icon.paths.length && icon.paths.every((path) => path?.length), `${state}: every native QIcon must render real SVG paths`)
  }
  const paths = (name) => name.split('|')[0].split('&&').map((path) => path.split('@@')[0])
  const expected = { button: iconData.fab.icon, clear: iconData.field.clear, dropdown: iconData.arrow.dropdown,
    left: iconData.tabs.left, right: iconData.tabs.right, up: iconData.tabs.up, down: iconData.tabs.down }
  for (const [name, data] of Object.entries(expected)) {
    if (name === 'button' && state === 'loading') continue
    if (name === 'clear' && !actual.specific.clear) continue
    assert.ok(actual.specific[name], `${state}: native ${name} icon must exist`)
    assert.deepEqual(actual.specific[name].paths, paths(data), `${state}: ${name} must use its compiled QDS SVG mapping`)
  }
  if (state === 'rest') assert.ok(actual.specific.clear, 'rest: actual clear-action SVG is required')
  if (state === 'error') assert.ok(actual.field.some((icon) => JSON.stringify(icon.paths) === JSON.stringify(paths(iconData.field.error))), 'error: actual native error SVG is required')
  return actual.all.length
}

const states = [
  ['rest', async () => {}],
  ['hover', (p) => p.locator('#button').hover()],
  ['pressed', async (p) => { await p.locator('#button').hover(); await p.mouse.down() }],
  ['focus', async (p) => { await p.mouse.up(); await p.mouse.move(850, 950); await p.locator('#button').focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab') }],
  ['loading', (p) => p.evaluate(() => fixture.set({ loading: true }))],
  ['disabled', async (p) => {
    await p.evaluate(() => fixture.set({ loading: false, disabled: true }))
    assert.equal(await p.locator('.field-fixture input').isDisabled(), true)
  }],
  ['readonly', async (p) => {
    await p.evaluate(() => fixture.set({ disabled: false, readonly: true }))
    assert.equal(await p.locator('.field-fixture input').getAttribute('readonly'), '')
  }],
  ['error', async (p) => {
    await p.evaluate(() => fixture.set({ readonly: false, error: true }))
    assert.equal(await p.locator('.field-fixture .q-field__messages').innerText(), 'Native error')
  }],
  ['field-focus', async (p) => {
    await p.evaluate(() => fixture.set({ error: false }))
    await p.locator('.field-fixture input').focus()
    assert.equal(await p.locator('.field-fixture input').evaluate((e) => e === document.activeElement), true)
  }],
  ['clear', async (p) => {
    assert.equal(await p.locator('.field-fixture .q-field__focusable-action').count(), 1)
    await p.locator('.field-fixture .q-field__focusable-action').click()
    assert.equal(await p.locator('.field-fixture input').inputValue(), '')
  }],
  ['dropdown', async (p) => {
    await p.locator('#dropdown').click()
    await p.locator('.q-menu').waitFor({ state: 'visible' })
    assert.equal(await p.locator('#dropdown').getAttribute('aria-expanded'), 'true')
  }],
  ['dropdown-escape', async (p) => { await p.keyboard.press('Escape'); await p.locator('.q-menu').waitFor({ state: 'detached' }) }],
  ['selected', async (p) => { await p.locator('#tabs .q-tab').nth(1).click(); await p.locator('#vertical .q-tab').nth(1).click() }],
  ['arrows', async (p) => {
    const arrows = p.locator('#tabs .q-tabs__arrow')
    assert.equal(await arrows.count(), 2)
    const before = await p.locator('#tabs .q-tabs__content').evaluate((e) => e.scrollLeft)
    await p.locator('#tabs .q-tabs__arrow--right').hover()
    await p.mouse.down()
    // Quasar scrolls in 5px steps: release at its own end state, never one step short.
    await p.locator('#tabs .q-tabs__arrow--right.q-tabs__arrow--faded').waitFor()
    await p.mouse.up()
    assert.ok(await p.locator('#tabs .q-tabs__content').evaluate((e) => e.scrollLeft) > before)
  }],
  ['menu', async (p) => {
    await p.locator('#menu-anchor').click()
    await p.locator('#portal-menu').waitFor({ state: 'visible' })
    assert.equal(await p.locator('#app #portal-menu').count(), 0, 'native portal must leave the mounted app')
    assert.equal(await p.locator('#portal-menu').evaluate((e) => document.body.contains(e)), true)
    await p.locator('#menu-item').hover()
  }],
  ['escape', async (p) => { await p.keyboard.press('Escape'); await p.locator('#portal-menu').waitFor({ state: 'detached' }) }],
]

const browser = await chromium.launch()
let checked = 0
let icons = 0
try {
  for (const layered of [false, true]) for (const mode of ['light', 'dark']) for (const profile of ['base', ...VARIANT_SCOPES]) {
    const file = profile === 'base' ? 'index.css' : `variants/${profile}.css`
    const css = readFileSync(new URL(`dist/css/${layered ? 'layered/' : ''}${file}`, root), 'utf8')
    const page = await mount(browser, css, { layered, mode, profile })
    const context = `${layered ? 'layered' : 'unlayered'}/${mode}/${profile}`
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    try {
      for (const [state, act] of states) {
        await act(page)
        await settle(page, `${context}/${state}`)
        icons += await assertNativeIcons(page, state)
        if (state === 'loading') assert.equal(await page.locator('#button .q-spinner').isVisible(), true)
        if (state === 'dropdown-escape') assert.equal(await page.locator('#dropdown').getAttribute('aria-expanded'), 'false')
        if (state === 'rest' && ['win', 'base'].includes(profile)) {
          assert.equal(await page.locator('#button').evaluate((el) => getComputedStyle(el).minHeight), profile === 'base' ? '40px' : '32px', context)
          // Base tabs are segmented since 86798b0: the indicator is display:none (its 2px is Quasar's native height), so only win draws the 3px pill.
          const indicator = await page.locator('#tabs .q-tab--active .q-tab__indicator').evaluate((el) => { const { display, height } = getComputedStyle(el); return { display, height } })
          if (profile === 'base') assert.equal(indicator.display, 'none', context)
          else assert.equal(indicator.height, '3px', context)
        }
        checked++
      }
      assert.deepEqual(errors, [], context)
      await page.evaluate(() => fixture.dispose())
      assert.equal(await page.locator('.q-menu').count(), 0)
    } catch (cause) { throw new Error(context, { cause }) }
    finally { await page.close() }
  }
  console.log(`native behaviour: ${checked} states; ${icons} SVG observations`)
} finally { await browser.close() }
