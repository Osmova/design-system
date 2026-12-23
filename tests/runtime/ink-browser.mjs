// Computed-paint proof for Ink: real Quasar controls, the real compiled QDS bundle,
// every selectable ink in light and dark, measured contrast and the e-ink promises
// (one ink plus one danger red, no blur, pen-drawn edges at 3:1, washed or circled selection, print face by default).
// INK_SHOTS=<dir> also writes a review board per ink and scheme there.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inlineBundleBrowser, root } from './inline-bundle-browser.mjs'
import { contrast } from './shadcn-fixtures.mjs'

const { chromium, assets } = inlineBundleBrowser('Ink')

const fontsDir = new URL('src/fonts/', root)
const fontFaces = readFileSync(new URL('ink.css', fontsDir), 'utf8')
  .replace(/url\('\.\/files\/([^']+)'\)/g, (_, file) => `url(data:font/woff2;base64,${readFileSync(new URL(`files/${file}`, fontsDir)).toString('base64')})`)

const fixture = `body { margin: 0; padding: 28px 32px 48px; background: var(--qds-surface-1); }
  #app { width: 900px; display: grid; gap: 22px; }
  .row { display: flex; gap: 14px; flex-wrap: wrap; align-items: center; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px 20px; }
  h6 { margin: 0 0 -8px; font-size: 0.8125rem; color: var(--qds-fg-muted); }
  .note { margin: 0; max-width: 640px; font-size: 0.9375rem; line-height: 1.55; color: var(--qds-fg-default); }
  .split { display: grid; grid-template-columns: 1fr 220px; gap: 24px; align-items: start; }`

const roles = ['primary', 'secondary', 'accent', 'positive', 'negative', 'warning', 'info']
const PATTERNED = ['positive', 'warning', 'info']

async function mount(browser, bodyClass, ink, options = {}) {
  const page = await browser.newPage({ viewport: { width: 964, height: 1100 }, reducedMotion: options.reducedMotion ?? 'reduce', forcedColors: options.forcedColors ?? 'none', contrast: options.contrast ?? 'no-preference', colorScheme: options.colorScheme ?? 'light' })
  await page.setContent(`<style>${fontFaces}</style><style>${assets.quasarCss}</style><style>${assets.qds}</style><style>${fixture}</style>`
    + `<body class="${bodyClass}" data-qds-ink="${ink}"><div id="app"></div></body>`)
  await page.addScriptTag({ content: assets.vue })
  await page.addScriptTag({ content: assets.quasar })
  await page.evaluate((roleNames) => {
    const { createApp, h, reactive, nextTick } = Vue
    const { QBtn, QInput, QTabs, QTab, QMenu, QList, QItem, QItemSection, QItemLabel, QSeparator, QChip, QToggle, QBadge, QBanner, QBar, QCard, QCheckbox } = Quasar
    const state = reactive({ value: 'Ruled paper', tab: 'notes', side: 'pens', menu: false, on: true, off: false })
    const field = (id, props) => h('div', { id }, h(QInput, { modelValue: state.value, 'onUpdate:modelValue': (v) => { state.value = v }, ...props }))
    const app = createApp({ setup: () => () => [
      h('div', { id: 'signature', class: 'text-h1' }, 'Field notes'),
      h('div', { id: 'display', class: 'text-h4 qds-display' }, 'Field notes'),
      h('h2', { id: 'heading', style: 'margin:0;font-size:1.5rem' }, 'Section heading'),
      h('p', { id: 'note', class: 'note' }, ['Reading text stays in the print face. ', h('em', { id: 'em' }, 'An aside'), ' and ', h('span', { id: 'hand', class: 'qds-hand' }, 'a handwritten note'), ' are opt-in.']),
      h('h6', 'Buttons'),
      h('div', { class: 'row' }, [
        h(QBtn, { id: 'button', label: 'Default', noCaps: true }),
        h(QBtn, { id: 'outline', label: 'Outline', outline: true }),
        h(QBtn, { id: 'flat', label: 'Flat', flat: true, color: 'primary' }),
        h(QBtn, { id: 'round', label: '+', round: true, color: 'primary' }),
        h(QBtn, { id: 'dense', label: 'Dense', dense: true }),
        h(QBtn, { id: 'disabled', label: 'Disabled', disable: true }),
      ]),
      h('div', { class: 'row' }, roleNames.map((role) => h(QBtn, { id: `fill-${role}`, label: role, color: role, unelevated: true }))),
      h('div', { class: 'row' }, [
        ...roleNames.map((role) => h(QChip, { id: `chip-${role}`, label: role, color: role })),
        h(QChip, { id: 'chip-selected', label: 'Selected', selected: true, clickable: true }),
      ]),
      h('h6', 'Switches'),
      h('div', { class: 'row', id: 'switches' }, [
        ['toggle-on', 'On', { modelValue: true }], ['toggle-off', 'Off', { modelValue: false }],
        ['toggle-dense-on', 'Dense on', { modelValue: true, dense: true }], ['toggle-dense-off', 'Dense off', { modelValue: false, dense: true }],
        ['toggle-disabled-on', 'Disabled on', { modelValue: true, disable: true }], ['toggle-disabled-off', 'Disabled off', { modelValue: false, disable: true }],
      ].map(([id, label, props]) => h(QToggle, { id, label, ...props }))),
      h('h6', 'Danger'),
      h('div', { class: 'row', id: 'danger' }, [
        h(QBtn, { id: 'danger-outline', label: 'Delete', outline: true, color: 'negative' }),
        h(QBtn, { id: 'danger-flat', label: 'Discard', flat: true, color: 'negative' }),
        h(QBadge, { id: 'badge-negative', label: '3 failed', color: 'negative' }),
        h(QBanner, { id: 'banner-negative', class: 'text-negative', dense: true }, () => 'Sync failed'),
      ]),
      h(QCard, { id: 'dark-card', dark: true, style: 'padding:16px;display:grid;gap:12px' }, () => [
        h(QBtn, { id: 'dark-button', label: 'Default' }), h(QBtn, { id: 'dark-primary', label: 'Primary', color: 'primary' }),
        h(QBtn, { id: 'dark-danger', label: 'Delete', color: 'negative' }), field('dark-field', { label: 'On a dark sheet', outlined: true }),
      ]),
      h(QCheckbox, { id: 'check', modelValue: true, label: 'Checked' }),
      h('h6', 'Fields'),
      h('div', { class: 'grid' }, [
        field('field', { label: 'Outlined', outlined: true, hint: 'Helper text' }),
        field('filled', { label: 'Filled', filled: true }),
        field('standard', { label: 'Standard' }),
        field('error-field', { label: 'With error', outlined: true, error: true, errorMessage: 'Required field', noErrorIcon: true }),
        field('readonly', { label: 'Read only', outlined: true, readonly: true }),
        field('disabled-field', { label: 'Disabled', outlined: true, disable: true }),
      ]),
      h('h6', 'Tabs & menu'),
      h('div', { class: 'split' }, [
        h('div', { style: 'display:grid;gap:18px' }, [
          h('div', { id: 'tabs' }, h(QTabs, { modelValue: state.tab, 'onUpdate:modelValue': (v) => { state.tab = v }, align: 'left' },
            () => [['overview', 'Overview'], ['notes', 'Notes'], ['sketches', 'Sketches'], ['archive', 'Archive']].map(([name, label]) => h(QTab, { name, label, disable: name === 'archive' })))),
          h('div', { id: 'vtabs' }, h(QTabs, { vertical: true, modelValue: state.side, 'onUpdate:modelValue': (v) => { state.side = v }, style: 'width:200px' },
            () => [['pens', 'Pens'], ['paper', 'Paper'], ['ink', 'Ink wells']].map(([name, label]) => h(QTab, { name, label })))),
          h(QBar, { id: 'dark-bar', dark: true }, () => h('span', 'Dark bar')),
        ]),
        h(QBtn, { id: 'anchor', label: 'Open menu', outline: true, onClick: () => { state.menu = true } }, () => h(QMenu, {
          id: 'menu', noParentEvent: true, modelValue: state.menu, 'onUpdate:modelValue': (v) => { state.menu = v }, transitionDuration: 0, anchor: 'bottom left', self: 'top left', offset: [0, 10],
        }, () => h(QList, { style: 'min-width:220px' }, () => [
          h(QItemLabel, { header: true }, () => 'Notebook'),
          h(QItem, { id: 'item', clickable: true, active: true }, () => h(QItemSection, {}, () => 'Current page')),
          h(QItem, { id: 'idle-item', clickable: true }, () => h(QItemSection, {}, () => 'Duplicate')),
          h(QItem, { clickable: true }, () => h(QItemSection, {}, () => 'Export as PDF')),
          h(QItem, { id: 'destructive-item', clickable: true, class: 'text-negative' }, () => h(QItemSection, {}, () => 'Delete page')),
          h(QSeparator, { id: 'separator' }),
          h(QItem, { clickable: true, disable: true }, () => h(QItemSection, {}, () => 'Tear out')),
        ]))),
      ]),
    ] })
    app.use(Quasar)
    app.mount('#app')
    window.ink = { state, async set(values) { Object.assign(state, values); await nextTick() } }
  }, roles)
  await page.evaluate(() => document.fonts.ready)
  return page
}

const read = (page, selector, properties, pseudo = null) => page.evaluate(([target, names, pseudoElement]) => {
  const element = document.querySelector(target)
  if (!element) return null
  const computed = getComputedStyle(element, pseudoElement)
  return Object.fromEntries(names.map((name) => [name, computed.getPropertyValue(name)]))
}, [selector, properties, pseudo])

// Chrome serializes a resolved color-mix() as `color(srgb r g b / a)` with 0..1 components.
const rgb = (value) => {
  const numbers = value.match(/[\d.]+/g)?.map(Number)
  assert.ok(numbers && numbers.length >= 3, `expected a resolved paint, got ${value}`)
  const scale = value.startsWith('color(') ? 255 : value.includes('%') ? 2.55 : 1
  return [numbers[0] * scale, numbers[1] * scale, numbers[2] * scale, numbers[3] ?? 1]
}
const hex = (value) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16)).concat(1)
const opaque = (value, context) => {
  const paint = rgb(value)
  assert.equal(paint[3], 1, `${context} must paint an opaque fill, got ${value}`)
  return paint
}
const rgb2hex = (paint) => `#${paint.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
// One ink: every opaque paint lies on the line from ink to paper (no second hue).
const onInkLine = (paint, ink, papers, declared, context) => {
  if (paint[3] === 0 || declared.some((color) => Math.hypot(...paint.slice(0, 3).map((v, i) => v - color[i])) < 1.5)) return
  const off = Math.min(...papers.map((paper) => {
    const d = ink.slice(0, 3).map((v, i) => v - paper[i])
    const t = Math.max(0, Math.min(1, d.reduce((sum, v, i) => sum + v * (paint[i] - paper[i]), 0) / d.reduce((sum, v) => sum + v * v, 0)))
    return Math.hypot(...paint.slice(0, 3).map((v, i) => v - (paper[i] + t * d[i])))
  }))
  assert.ok(off < 4, `${context}: ${paint.map(Math.round)} is a second hue off the ink line`)
}

const PAINT = ['color', 'background-color', 'background-image', 'border-top-color', 'border-image-source', 'mask-image', 'box-shadow', 'font-family', 'font-style', 'transform', 'content', 'display']
// Pen strokes are images: their colour is the fill of the drawing.
const strokes = (value, context) => {
  const found = [...value.matchAll(/(?:fill|stroke)='%23([0-9a-f]{6})'/g)].map(([, code]) => hex(`#${code}`))
  assert.ok(found.length, `${context} is drawn with the pen, got ${value.slice(0, 80)}`)
  return found
}

const results = []
const record = (context, label, ratio, minimum) => {
  results.push({ context, label, contrast: Number(ratio.toFixed(3)), minimum })
  assert.ok(ratio >= minimum, `${context} ${label}: computed contrast ${ratio.toFixed(3)} < ${minimum}`)
}
const noBlur = (shadow, context) => {
  for (const layer of shadow === 'none' ? [] : shadow.split(/,(?![^(]*\))/)) {
    const lengths = layer.replace(/(rgba?|color)\([^)]*\)/g, '').match(/-?[\d.]+px/g) ?? []
    assert.ok(!lengths[2] || parseFloat(lengths[2]) === 0, `${context}: ink never blurs depth, got ${shadow}`)
  }
}

// Shapes and shells that only differ by their classes.
const btn = (id, classes, label = 'Go') => `<button id="${id}" class="q-btn q-btn-item ${classes}"><span class="q-btn__content">${label}</span></button>`
const table = (id, separator) => `<div class="q-table__container q-table--${separator}-separator" id="${id}"><div class="q-table__middle"><table class="q-table"><thead><tr><th>Name</th></tr></thead><tbody><tr id="${id}-row"><td>One</td></tr><tr class="selected"><td>Two <div class="q-checkbox"><div class="q-checkbox__inner q-checkbox__inner--truthy"><div class="q-checkbox__bg"></div></div></div></td></tr><tr><td>Three</td></tr></tbody></table></div></div>`
const CASES = `<div class="row">
  ${btn('c-round', 'q-btn--round q-btn--unelevated bg-negative', '+')}${btn('c-square', 'q-btn--square q-btn--unelevated bg-negative')}${btn('c-off', 'q-btn--rectangle disabled bg-negative')}${btn('c-soft', 'q-btn--rectangle disabled')}${btn('c-off-round', 'q-btn--round disabled bg-primary', '+')}
  <div class="q-btn-group">${btn('c-group', 'q-btn--rectangle bg-negative')}${btn('c-group-2', 'q-btn--rectangle')}</div>
  <div class="q-btn-group q-btn-group--rounded">${btn('c-pill', 'q-btn--rectangle q-btn--rounded')}${btn('c-pill-2', 'q-btn--rectangle q-btn--rounded')}</div></div>
  <div id="c-primary" class="q-header bg-primary text-white" style="position:relative;padding:8px"><span id="c-text">Header</span>${btn('c-flat', 'q-btn--flat')}${btn('c-default', 'q-btn--rectangle')}${btn('c-inner', 'q-btn--rectangle bg-primary')}<span class="text-negative" id="c-danger">Failed</span>
    <div class="q-item q-item--active" id="c-item">Current</div></div>
  <div class="q-dialog__inner"><div class="q-card" id="c-dialog">Sheet</div></div>
  <div class="q-dialog__inner q-dialog__inner--maximized"><div class="q-card" id="c-maximized">Sheet</div></div>
  <div class="q-dialog__inner"><div class="q-card q-bottom-sheet" id="c-sheet">Sheet</div></div>
  <div class="q-dialog__inner"><form><div class="q-card" id="c-wrapped">Sheet</div></form></div>
  <div class="q-card q-card--dark" id="c-dark"><div class="q-toolbar" id="c-toolbar">Tools</div></div>
  <div class="q-list"><a class="q-item q-router-link--exact-active" id="c-link">Here</a></div>
  <div class="q-list"><div class="q-item q-item--active q-manual-focusable--focused" id="c-option">Option</div><a class="q-item q-item--active" id="c-current" tabindex="0" href="#x">Current</a></div>
  <div class="q-btn-group q-btn-toggle">${btn('c-seg', 'q-btn--rectangle q-btn--flat', 'One').replace('<button', '<button aria-pressed="true"')}${btn('c-seg-2', 'q-btn--rectangle q-btn--flat', 'Two')}</div>
  ${btn('c-literal', 'q-btn--outline q-btn--rectangle q-btn--rounded text-orange')}${btn('c-literal-round', 'q-btn--outline q-btn--round text-orange', '+')}
  <div class="q-badge q-badge--outline text-grey" id="c-badge">Tag</div>
  <div class="q-linear-progress" id="c-progress"><div class="q-linear-progress__track"></div><div class="q-linear-progress__model q-linear-progress__model--determinate"></div></div>
  <div class="q-chip q-chip--selected" id="c-chip">Picked</div>
  <div class="q-table__container q-markup-table" id="c-markup"><table class="q-table"><tbody><tr><td>One</td></tr></tbody></table></div>
  ${table('c-lines', 'horizontal')}${table('c-plain', 'none')}`
const cases = (page) => page.evaluate((html) => document.querySelector('#app').insertAdjacentHTML('beforeend', html), CASES)

// Quasar's own markup for states that depend on its classes.
const extras = (page) => page.evaluate(async () => {
  const { createApp, h, nextTick } = Vue
  const { QBtn, QBtnToggle, QBtnGroup, QBadge, QAvatar, QCard, QPagination, QLinearProgress, QEditor, QTime, QDate } = Quasar
  const options = [{ label: 'One', value: 1 }, { label: 'Two', value: 2 }]
  const nested = (id) => [h(QBadge, { id: `${id}-badge`, color: 'primary', label: '3' }), h(QAvatar, { id: `${id}-avatar`, color: 'primary' }, () => 'A'), h(QBtn, { id: `${id}-off`, label: 'Off', color: 'primary', disable: true })]
  const host = document.querySelector('#app').appendChild(document.createElement('div'))
  createApp({ render: () => h('div', [
    h(QCard, { id: 'x-solid', class: 'bg-primary text-white' }, () => nested('x-solid')),
    h(QCard, { id: 'x-dark', dark: true }, () => nested('x-dark')),
    h('div', { id: 'x-sheet' }, nested('x-sheet')),
    h(QBtn, { id: 'x-off', label: 'Off', disable: true }), h(QBtn, { id: 'x-off-outline', label: 'Off', outline: true, color: 'primary', disable: true }),
    h(QBtn, { id: 'x-off-flat', label: 'Off', flat: true, disable: true }), h(QBtn, { id: 'x-off-round', label: '+', round: true, disable: true }),
    h(QBtn, { id: 'x-off-role', label: 'Off', color: 'positive', disable: true }), h(QBtn, { id: 'x-off-literal', label: 'Off', outline: true, color: 'orange', disable: true }),
    h(QBtnToggle, { id: 'x-toggle', modelValue: 1, options, disable: true }), h(QBtnToggle, { id: 'x-toggle-live', modelValue: 1, options }),
    h(QBtn, { id: 'x-bold', class: 'text-weight-bold', label: 'Bold', outline: true }),
    h(QBtnGroup, { outline: true }, () => [h(QBtn, { id: 'x-grouped', label: 'Go', outline: true, color: 'orange' })]),
    h(QPagination, { id: 'x-pages', modelValue: 1, max: 5, directionLinks: true }),
    h(QLinearProgress, { id: 'x-size', value: 0.5, size: '20px' }), h(QLinearProgress, { id: 'x-query', query: true }),
    h(QEditor, { id: 'x-editor', modelValue: '', flat: true }),
    h(QTime, { id: 'x-time', modelValue: '10:30', color: 'primary' }), h(QDate, { id: 'x-date', modelValue: '2030/01/15' }),
  ]) }).use(Quasar).mount(host)
  await nextTick()
})

const INKS = ['charcoal', 'black', 'navy']
const shots = process.env.INK_SHOTS
const browser = await chromium.launch()
try {
  for (const ink of INKS) for (const [scheme, bodyClass] of [['light', 'qds-ui qds-variant-ink qds-theme-light'], ['dark', 'qds-ui qds-variant-ink qds-theme-dark body--dark']]) {
    const at = `${ink}/${scheme}`
    const page = await mount(browser, bodyClass, ink)
    try {
      const tokens = await read(page, 'body', ['--qds-text-strong', '--qds-surface-0', '--qds-fg-negative', '--qds-fg-disabled', '--_qds-ink-wash', '--_qds-ink-wash-strong', 'background-color'])
      const inkPaint = hex(tokens['--qds-text-strong'].trim())
      const paper = hex(tokens['--qds-surface-0'].trim())
      const danger = hex(tokens['--qds-fg-negative'].trim())
      const pageFill = opaque(tokens['background-color'], `${at} page`)
      const same = (value, expected, label) => assert.deepEqual(rgb(value).slice(0, 3), expected.slice(0, 3), `${at} ${label}`)
      const both = (label, color, minimum) => { record(at, `${label} on a sheet`, contrast(color, paper), minimum); record(at, `${label} on the page`, contrast(color, pageFill), minimum) }
      assert.notDeepEqual(pageFill.slice(0, 3), paper.slice(0, 3), `${at} sheets lie one tone above the page`)
      assert.ok(contrast(pageFill, paper) < 1.25, `${at} page and sheets stay the same paper`)
      both('ink', inkPaint, 7)
      both('danger red', danger, 4.5)
      both('disabled ink', hex(tokens['--qds-fg-disabled'].trim()), 3)
      assert.ok(danger[0] > danger[1] + 60 && danger[0] > danger[2] + 60, `${at} danger is a red, got ${danger}`)
      await page.evaluate(() => window.ink.set({ menu: true }))
      await page.waitForSelector('.q-menu', { state: 'visible' })
      if (shots) await page.screenshot({ path: `${shots}/ink-${ink}-${scheme}.png`, fullPage: true })

      const s = {}
      for (const [name, selector, pseudo] of [
        ['button', '#button'], ['outline', '#outline'], ['flat', '#flat'], ['disabled', '#disabled'],
        ['field', '#field .q-field__control'], ['fieldNative', '#field input'], ['fieldLabel', '#field .q-field__label'], ['hint', '#field .q-field__bottom'],
        ['tabActive', '#tabs .q-tab--active'], ['tabIdle', '#tabs .q-tab:not(.q-tab--active):not(.disabled)'], ['tabStroke', '#tabs .q-tab--active', '::after'], ['vtabActive', '#vtabs .q-tab--active'], ['vtabWash', '#vtabs .q-tab--active', '::after'],
        ['tabLabel', '#tabs .q-tab--active .q-tab__label'], ['indicator', '#tabs .q-tab--active .q-tab__indicator'],
        ['menu', '.q-menu'], ['menuItem', '.q-menu .q-item--active'], ['menuWash', '.q-menu .q-item--active', '::before'], ['destructive', '.q-menu #destructive-item'], ['menuIdle', '.q-menu #idle-item'], ['menuHeader', '.q-menu .q-item__label--header'],
        ['chipSelected', '#chip-selected'], ['chipLoop', '#chip-selected', '::before'], ['signature', '#signature'], ['display', '#display'], ['heading', '#heading'], ['note', '#note'], ['em', '#em'], ['hand', '#hand'],
        ['fieldRule', '#field .q-field__control', '::before'], ['filledRule', '#filled .q-field__control', '::before'], ['standardRule', '#standard .q-field__control', '::before'],
        ['errorRule', '#error-field .q-field__control', '::before'], ['readonlyRule', '#readonly .q-field__control', '::before'], ['disabledRule', '#disabled-field .q-field__control', '::before'],
        ['checkBox', '#check .q-checkbox__bg', '::before'], ['checkTick', '#check .q-checkbox__bg', '::after'],
      ]) s[name] = await read(page, selector, PAINT, pseudo)
      const menuFill = opaque(s.menu['background-color'], `${at} menu`)
      const wash = rgb(s.menuWash['background-color'])
      const washes = ['--_qds-ink-wash', '--_qds-ink-wash-strong'].map((name) => rgb(tokens[name])).concat([hex(tokens['--qds-fg-disabled'].trim())])

      const track = await read(page, '#tabs .q-tabs__content', ['padding-top', 'background-color'])
      assert.equal(rgb(track['background-color'])[3], 0, `${at} tabs carry no segmented track`)
      assert.equal(parseFloat(track['padding-top']), 0, `${at} tabs track has no inset`)
      const bar = await page.locator('#dark-bar').evaluate((el) => {
        const probe = document.createElement('span')
        probe.style.background = 'var(--qds-bar-dark-bg)'
        el.append(probe)
        const expected = getComputedStyle(probe).backgroundColor
        probe.remove()
        const { color, backgroundColor } = getComputedStyle(el)
        return { expected, color, backgroundColor }
      })
      assert.deepEqual(opaque(bar.backgroundColor, `${at} dark bar`), opaque(bar.expected, `${at} dark bar token`), `${at} dark bar paints --qds-bar-dark-bg`)
      record(at, 'dark bar text', contrast(rgb(bar.color), rgb(bar.backgroundColor)), 4.5)

      for (const [label, sample] of [['button label', s.button], ['outline label', s.outline], ['flat label', s.flat], ['field text', s.fieldNative], ['field label', s.fieldLabel], ['field hint', s.hint], ['idle tab', s.tabIdle], ['active tab', s.tabActive], ['reading text', s.note]]) both(label, rgb(sample.color), 4.5)
      for (const [label, sample, fill] of [['menu item', s.menuIdle, menuFill], ['menu header', s.menuHeader, menuFill], ['current menu item', s.menuItem, wash], ['current vertical tab', s.vtabActive, rgb(s.vtabWash['background-color'])], ['selected chip', s.chipSelected, paper]]) record(at, label, contrast(rgb(sample.color), fill), 4.5)
      const filled = await read(page, '#filled .q-field__control', ['background-color'])
      const filledLabel = await read(page, '#filled .q-field__label', ['color'])
      record(at, 'filled field label', contrast(rgb(filledLabel.color), opaque(filled['background-color'], `${at} filled field`)), 4.5)

      // Pen edges: controls carry the ink itself.
      for (const [label, sample] of [['button frame', s.button], ['outline frame', s.outline], ['menu frame', s.menu]]) {
        const pens = strokes(sample['border-image-source'], `${at} ${label}`)
        assert.ok(pens.some((pen) => pen.join() === inkPaint.join()), `${at} ${label} uses the ink`)
      }
      for (const [label, sample] of [['outlined field rule', s.fieldRule], ['filled field rule', s.filledRule], ['standard field rule', s.standardRule], ['checkbox', s.checkBox], ['checkbox tick', s.checkTick], ['active tab stroke', s.tabStroke], ['selected chip loop', s.chipLoop]]) {
        assert.match(sample['mask-image'], /^url\("data:image\/svg/, `${at} ${label} is drawn`)
        same(sample['background-color'], inkPaint, `${label} is ink`)
      }
      assert.equal(s.tabStroke.transform, 'none', `${at} the active tab shows its stroke`)
      assert.equal(s.indicator.display, 'none', `${at} tabs carry no Fluent indicator rail`)
      assert.match(s.errorRule['mask-image'], /^url/, `${at} errors are a drawn wave`)
      assert.notEqual(s.errorRule['mask-image'], s.fieldRule['mask-image'], `${at} the error line differs by shape, not only by colour`)
      assert.notEqual(s.disabledRule['mask-image'], s.fieldRule['mask-image'], `${at} the disabled line differs by shape`)
      same(s.errorRule['background-color'], danger, 'error wave is the danger red')
      record(at, 'disabled field line', contrast(rgb(s.disabledRule['background-color']), paper), 3)

      // Roles without hue: solid ink, a wash or a fill pattern whose centre stays clear for the ink label.
      for (const role of roles) {
        for (const kind of ['fill', 'chip']) {
          const rest = await read(page, `#${kind}-${role}`, PAINT)
          const pen = role === 'negative' ? danger : inkPaint
          if (role === 'primary') {
            if (kind === 'chip') same(rest['background-color'], inkPaint, 'primary chip is solid ink')
            else assert.ok(strokes(rest['border-image-source'], `${at} primary fill`).some((paint) => paint.join() === inkPaint.join()), `${at} primary button is a solid ink shape`)
            record(at, `${role} ${kind} label`, contrast(rgb(rest.color), inkPaint), 4.5)
            continue
          }
          same(rest.color, pen, `${role} ${kind} label is ${role === 'negative' ? 'the danger red' : 'ink'}`)
          both(`${role} ${kind} label`, pen, 4.5)
          record(at, `${role} ${kind} label on a wash`, contrast(pen, hex(rgb2hex(wash))), 4.5)
          if (PATTERNED.includes(role)) assert.match(rest['background-image'], /linear-gradient.*url\("data:image\/svg/, `${at} ${role} ${kind} clears its label over the pattern`)
          if (kind === 'fill') assert.ok(strokes(rest['border-image-source'], `${at} ${role} fill`).some((paint) => paint.join() === pen.join()), `${at} ${role} fill keeps its own pen edge`)
          else same(rest['border-top-color'], pen, `${role} chip edge`)
        }
        if (role === 'primary') continue
        const rest = await read(page, `#fill-${role}`, ['border-image-source'])
        await page.hover(`#fill-${role}`)
        assert.notEqual((await read(page, `#fill-${role}`, ['border-image-source']))['border-image-source'], rest['border-image-source'], `${at} ${role} hover leans on the pen`)
      }
      // Pressing lays a tone between the fill and its label.
      const over = (top, under) => top.slice(0, 3).map((channel, i) => channel * top[3] + under[i] * (1 - top[3])).concat(1)
      for (const role of roles) {
        await page.hover(`#fill-${role}`)
        await page.mouse.down()
        await page.waitForFunction(([id, least]) => Number(getComputedStyle(document.querySelector(id), '::before').backgroundColor.match(/[\d.]+(?=\)$)/)?.[0]) > least, [`#fill-${role}`, role === 'primary' ? 0.15 : 0], { timeout: 5000 })
        const pressed = await read(page, `#fill-${role}`, ['color'])
        const tone = await read(page, `#fill-${role}`, ['background-color'], '::before')
        await page.mouse.up()
        assert.ok(rgb(tone['background-color'])[3] > 0, `${at} ${role} shows its pressed state`)
        const face = over(rgb(tone['background-color']), role === 'primary' ? inkPaint : role === 'accent' ? hex(rgb2hex(wash)) : paper)
        record(at, `${role} pressed label`, contrast(over(rgb(pressed.color), face), face), 4.5)
      }
      await page.mouse.move(0, 0)
      same(s.disabled.color, hex(tokens['--qds-fg-disabled'].trim()), 'disabled button label is greyed')
      assert.notEqual(s.disabled['border-image-source'], s.button['border-image-source'], `${at} disabled buttons are pencilled`)

      const errorText = await read(page, '#error-field .q-field__bottom', ['color'])
      same(errorText.color, danger, 'error message is the danger red')
      same(s.destructive.color, danger, 'destructive menu item is the danger red')
      const banner = await read(page, '#banner-negative', ['border-image-source'])
      assert.ok(strokes(banner['border-image-source'], `${at} negative banner`).some((pen) => pen.join() === danger.join()), `${at} negative banner sits in a red frame`)
      for (const [label, selector] of [['negative outline button', '#danger-outline'], ['negative flat button', '#danger-flat'], ['negative badge', '#badge-negative']]) same((await read(page, selector, ['color'])).color, danger, `${label} text is the danger red`)

      // A dark sheet on this page redraws every stroke in its own ink.
      const dark = await read(page, '#dark-card', ['background-color'])
      const sheet = opaque(dark['background-color'], `${at} dark sheet`)
      for (const id of ['dark-button', 'dark-danger']) {
        const sample = await read(page, `#${id}`, ['color', 'background-color', 'border-image-source'])
        const face = rgb(sample['background-color'])[3] === 1 ? rgb(sample['background-color']) : sheet
        record(at, `${id} label`, contrast(rgb(sample.color), face), 4.5)
        record(at, `${id} frame`, contrast(strokes(sample['border-image-source'], `${at} ${id}`)[0], sheet), 3)
      }
      const darkPrimary = await read(page, '#dark-primary', ['color', 'border-image-source'])
      record(at, 'dark sheet primary label', contrast(rgb(darkPrimary.color), strokes(darkPrimary['border-image-source'], `${at} dark primary`)[0]), 4.5)
      const darkRule = await read(page, '#dark-field .q-field__control', ['background-color'], '::before')
      record(at, 'dark sheet field rule', contrast(rgb(darkRule['background-color']), sheet), 3)

      // Switches: a dot sliding along a line; off is a ring, on is a blot.
      const shapes = {}
      for (const [id, on, disabled] of [['toggle-on', true, false], ['toggle-off', false, false], ['toggle-dense-on', true, false], ['toggle-dense-off', false, false], ['toggle-disabled-on', true, true], ['toggle-disabled-off', false, true]]) {
        const line = await read(page, `#${id} .q-toggle__track`, ['background-color', 'mask-image'])
        const knob = await read(page, `#${id} .q-toggle__thumb`, ['background-color', 'mask-image'], '::after')
        const geometry = await page.evaluate((target) => {
          const inner = document.querySelector(`${target} .q-toggle__inner`).getBoundingClientRect()
          const thumb = document.querySelector(`${target} .q-toggle__thumb`).getBoundingClientRect()
          return { start: thumb.left - inner.left, end: inner.right - thumb.right }
        }, `#${id}`)
        assert.ok(on ? geometry.end < geometry.start : geometry.start < geometry.end, `${at} ${id} knob sits at the ${on ? 'end' : 'start'}`)
        if (!disabled) { same(line['background-color'], inkPaint, `${id} line is ink`); same(knob['background-color'], inkPaint, `${id} knob is ink`) }
        both(`${id} line`, rgb(line['background-color']), 3)
        both(`${id} knob`, rgb(knob['background-color']), 3)
        shapes[id] = knob['mask-image']
      }
      assert.notEqual(shapes['toggle-on'], shapes['toggle-off'], `${at} on and off differ by shape, not only by position`)

      // E-ink physics: flat, hard-edged depth and one ink everywhere.
      for (const [label, sample] of [['button', s.button], ['field', s.field], ['menu', s.menu], ['tab', s.tabActive]]) noBlur(sample['box-shadow'], `${at} ${label}`)
      for (const [label, sample] of Object.entries(s)) {
        if (['errorRule', 'destructive'].includes(label)) continue
        for (const key of ['color', 'background-color']) onInkLine(rgb(sample[key]), inkPaint, [paper, pageFill], washes, `${at} ${label} ${key}`)
      }

      // Print face for everything, the signature for the two largest titles, handwriting only on request.
      for (const [label, sample] of [['button', s.button], ['field', s.fieldNative], ['menu item', s.menuIdle], ['menu header', s.menuHeader], ['tab', s.tabLabel], ['heading', s.heading], ['reading text', s.note], ['display title', s.display], ['em', s.em]]) {
        assert.match(sample['font-family'], /^"?Literata/, `${at} ${label} uses the print face`)
      }
      assert.equal(s.display['font-style'], 'italic', `${at} display titles are italic`)
      assert.match(s.signature['font-family'], /^"?Mrs Saint Delafield/, `${at} large titles are signed`)
      assert.match(s.hand['font-family'], /^"?Caveat/, `${at} qds-hand is handwritten`)

      await page.evaluate(() => window.ink.set({ menu: false }))
      await page.waitForSelector('.q-menu', { state: 'detached' })
      await page.focus('#button')
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      const ring = await read(page, '#button', ['outline-width', 'outline-style', 'outline-color'])
      assert.equal(ring['outline-style'], 'solid', `${at} button focus ring is drawn`)
      assert.ok(parseFloat(ring['outline-width']) >= 2, `${at} focus ring width ${ring['outline-width']}`)
      both('button focus ring', rgb(ring['outline-color']), 3)
      await page.focus('#field input')
      await page.waitForSelector('#field .q-field--highlighted')
      const rule = await read(page, '#field .q-field__control', ['mask-image', 'background-color', 'height'], '::before')
      assert.notEqual(rule['mask-image'], s.fieldRule['mask-image'], `${at} focused field draws its heavier rule`)
      both('field focus rule', rgb(rule['background-color']), 3)
    } finally { await page.close() }
  }

  for (const ink of INKS) for (const [scheme, bodyClass] of [['light', 'qds-ui qds-variant-ink qds-theme-light'], ['dark', 'qds-ui qds-variant-ink qds-theme-dark body--dark']]) {
    const at = `${ink}/${scheme}`
    const page = await mount(browser, bodyClass, ink)
    try {
      await cases(page)
      const get = async (selector, property, pseudo) => (await read(page, selector, [property], pseudo))[property]
      const tokens = await read(page, 'body', ['--qds-text-strong', '--qds-fg-negative'])
      const [inkPaint, danger] = Object.values(tokens).map((value) => hex(value.trim()))
      for (const id of ['c-round', 'c-square', 'c-group', 'c-pill']) {
        assert.equal(await get(`#${id}`, 'border-image-source'), 'none', `${at} ${id} drops the rectangular drawing`)
        await page.hover(`#${id}`)
        assert.equal(await get(`#${id}`, 'border-image-source'), 'none', `${at} ${id} keeps its shape on hover`)
      }
      assert.deepEqual(rgb(await get('#c-square', 'border-top-color')).slice(0, 3), danger.slice(0, 3), `${at} square negative keeps a red edge`)
      assert.equal(await get('#c-pill', 'border-top-width'), '0px', `${at} rounded groups draw one outline`)
      assert.equal(await get('#c-off', 'border-image-source'), await get('#c-soft', 'border-image-source'), `${at} disabled negative is pencilled like any disabled button`)
      assert.match(await get('#c-off-round', 'mask-image', '::after'), /^url/, `${at} disabled round primary keeps its ring`)

      const fill = opaque(await get('#c-primary', 'background-color'), `${at} ink header`)
      assert.deepEqual(fill.slice(0, 3), inkPaint.slice(0, 3), `${at} ink header is solid ink`)
      for (const id of ['c-flat', 'c-danger']) record(at, `${id} on an ink header`, contrast(rgb(await get(`#${id}`, 'color')), fill), 4.5)
      if (scheme === 'light') record(at, 'text-white on an ink header', contrast(rgb(await get('#c-text', 'color')), fill), 4.5)
      record(at, 'current item on an ink header', contrast(rgb(await get('#c-item', 'color')), rgb(await get('#c-item', 'background-color', '::before'))), 4.5)
      for (const id of ['c-default', 'c-inner']) {
        const face = opaque(await get(`#${id}`, 'background-color'), `${at} ${id}`)
        record(at, `${id} label on an ink header`, contrast(rgb(await get(`#${id}`, 'color')), face), 4.5)
        record(at, `${id} edge on an ink header`, contrast(strokes(await get(`#${id}`, 'border-image-source'), `${at} ${id}`)[0], fill), 3)
      }
      record(at, 'toolbar in a dark sheet', contrast(rgb(await get('#c-toolbar', 'color')), opaque(await get('#c-toolbar', 'background-color'), `${at} toolbar`)), 4.5)

      assert.match(await get('#c-dialog', 'border-image-source'), /^url/, `${at} dialogs are framed`)
      assert.notEqual(await get('#c-dialog', 'border-image-outset'), '0', `${at} dialogs carry the hatched shadow`)
      for (const id of ['c-maximized', 'c-sheet']) assert.deepEqual([await get(`#${id}`, 'border-image-source'), await get(`#${id}`, 'border-top-width')], ['none', '0px'], `${at} ${id} has no frame`)
      assert.equal(await get('#c-sheet', 'border-bottom-left-radius'), '0px', `${at} bottom sheets end square`)
      assert.match(await get('#c-wrapped', 'border-image-source'), /^url/, `${at} a wrapped dialog card is framed`)
      assert.match(await get('#c-lines-row td', 'background-image'), /^url/, `${at} horizontal separators are ruled`)
      assert.equal(await get('#c-plain-row td', 'background-image'), 'none', `${at} separator="none" rules no rows`)
      assert.equal(await get('#c-markup', 'overflow-x'), 'auto', `${at} wide markup tables scroll`)

      assert.equal(await get('#c-option', 'outline-style'), 'solid', `${at} the keyboard option is outlined`)
      assert.ok(parseFloat(await get('#c-option', 'outline-width')) >= 2, `${at} keyboard option ring`)
      record(at, 'selected segment without its drawing', contrast(rgb(await get('#c-seg', 'color')), opaque(await get('#c-seg', 'background-color'), `${at} segment`)), 4.5)
      assert.equal(await get('#c-literal', 'border-top-color'), await get('#c-literal', 'color'), `${at} a rounded literal outline keeps its colour`)
      assert.equal(await get('#c-literal-round', 'border-top-style') === 'solid' && await get('#c-literal-round', 'border-top-color') === await get('#c-literal-round', 'color'), false, `${at} a round literal outline draws one ring`)
      record(at, 'outline badge edge', contrast(rgb(await get('#c-badge', 'border-top-color')), opaque(await get('#c-badge', 'background-color'), `${at} outline badge`)), 3)

      await extras(page)
      const muted = hex((await get('body', '--qds-fg-disabled')).trim())
      for (const place of ['x-solid', 'x-dark', 'x-sheet']) {
        const around = place === 'x-sheet' ? rgb(await get('body', 'background-color')) : opaque(await get(`#${place}`, 'background-color'), `${at} ${place}`)
        for (const part of ['badge', 'avatar']) {
          const face = opaque(await get(`#${place}-${part}`, 'background-color'), `${at} ${place} ${part}`)
          record(at, `${place} primary ${part} text`, contrast(rgb(await get(`#${place}-${part}`, 'color')), face), 4.5)
          record(at, `${place} primary ${part} shape`, contrast(face, around), 3)
        }
        record(at, `${place} disabled label`, contrast(rgb(await get(`#${place}-off`, 'color')), around), 3)
      }
      for (const id of ['x-off', 'x-off-outline', 'x-off-flat', 'x-off-round', 'x-off-role', 'x-toggle .q-btn:last-child', 'x-toggle [aria-pressed="true"]', 'x-pages .q-btn.disabled']) assert.deepEqual(rgb(await get(`#${id}`, 'color')).slice(0, 3), muted.slice(0, 3), `${at} #${id} reads as disabled`)
      assert.equal(await get('#x-off-literal', 'opacity'), '0.45', `${at} a disabled literal outline fades`)
      for (const [label, selector] of [['clock number', '#x-time .q-time__clock-position--active'], ['current page', '#x-pages [aria-current="page"]'], ['chosen day', '#x-date .q-date__calendar-item .bg-primary']]) record(at, `${label} without its drawing`, contrast(rgb(await get(selector, 'color')), opaque(await get(selector, 'background-color'), `${at} ${label}`)), 4.5)
      assert.match(await get('#x-bold', 'border-image-source'), /^url/, `${at} type classes keep the pen frame`)
      assert.equal(await get('#x-grouped', 'border-top-width'), '0px', `${at} a literal outline adds no second frame in a group`)
      assert.equal(await get('#x-size', 'height'), '20px', `${at} progress follows its size`)
      assert.equal(rgb(await get('#x-query .q-linear-progress__model', 'background-color'))[3], 0, `${at} the indeterminate bar shows its movement`)
      assert.equal(await get('#x-editor', 'border-image-source'), 'none', `${at} a flat editor has no frame`)

      const wave = await get('#error-field .q-field__control', 'mask-position', '::before')
      await page.focus('#error-field input')
      await page.waitForSelector('#error-field .q-field--focused')
      assert.notEqual(await get('#error-field .q-field__control', 'mask-position', '::before'), wave, `${at} a focused error doubles its wave`)
    } finally { await page.close() }

    const crisp = await mount(browser, bodyClass, ink, { contrast: 'more' })
    try {
      await cases(crisp)
      const inkPaint = hex((await read(crisp, 'body', ['--qds-text-strong']))['--qds-text-strong'].trim())
      assert.deepEqual(strokes((await read(crisp, '#c-lines-row td', ['background-image']))['background-image'], `${at} crisp row`)[0], inkPaint, `${at} increased contrast rules rows in full ink`)
      assert.deepEqual(rgb((await read(crisp, '#readonly .q-field__control', ['background-color'], '::before'))['background-color']).slice(0, 3), inkPaint.slice(0, 3), `${at} increased contrast inks pencil lines`)
      const width = async () => parseFloat((await read(crisp, '#c-current', ['outline-width']))['outline-width'])
      assert.equal(await width(), 1, `${at} increased contrast outlines the current row`)
      await crisp.focus('#c-current')
      await crisp.keyboard.press('Shift+Tab')
      await crisp.keyboard.press('Tab')
      assert.ok(await crisp.evaluate(() => document.activeElement?.id === 'c-current'), `${at} current row takes focus`)
      assert.ok(await width() >= 2, `${at} increased contrast keeps the focus ring on the current row`)
    } finally { await crisp.close() }
  }

  // System colours can oppose the app's own scheme.
  for (const colorScheme of ['light', 'dark']) {
    const page = await mount(browser, 'qds-ui qds-variant-ink qds-theme-light', 'charcoal', { forcedColors: 'active', colorScheme })
    try {
      await cases(page)
      const get = async (selector, property, pseudo) => (await read(page, selector, [property], pseudo))[property]
      const system = await page.evaluate(() => Object.fromEntries(['CanvasText', 'GrayText', 'Highlight', 'HighlightText'].map((name) => {
        const probe = document.body.appendChild(document.createElement('i')); probe.style.cssText = `color:${name};forced-color-adjust:none`
        const value = getComputedStyle(probe).color; probe.remove(); return [name, value]
      })))
      assert.equal(await get('#toggle-on .q-toggle__thumb', 'background-color', '::after'), system.CanvasText, `forced ${colorScheme}: the on dot is system ink`)
      assert.equal(await get('#error-field .q-field__control', 'background-color', '::before'), system.CanvasText, `forced ${colorScheme}: the error wave is system ink`)
      for (const selector of ['#c-link', '#c-chip', '#c-item', '#vtabs .q-tab--active', '#c-lines tr.selected td']) {
        assert.equal(await get(selector, 'background-color'), system.Highlight, `forced ${colorScheme}: ${selector} is highlighted`)
        assert.equal(await get(selector, 'color'), system.HighlightText, `forced ${colorScheme}: ${selector} text`)
      }
      assert.equal(await get('#c-progress', 'border-top-width'), '1px', `forced ${colorScheme}: progress keeps its frame`)
      assert.equal(await get('#c-progress .q-linear-progress__model', 'background-color'), system.CanvasText, `forced ${colorScheme}: progress is system ink`)
      await extras(page)
      for (const id of ['c-off-round', 'x-off-round']) assert.deepEqual([await get(`#${id}`, 'border-top-color'), await get(`#${id}`, 'content', '::after')], [system.GrayText, 'none'], `forced ${colorScheme}: ${id} has one grey ring`)
      for (const selector of ['#x-toggle-live [aria-pressed="true"]', '#x-pages [aria-current="page"]', '#x-date .q-date__calendar-item .bg-primary']) assert.deepEqual([await get(selector, 'background-color'), await get(selector, 'color')], [system.Highlight, system.HighlightText], `forced ${colorScheme}: ${selector} is highlighted`)
      for (const selector of ['#c-link', '#c-chip']) assert.equal(await get(selector, 'content', '::before'), 'none', `forced ${colorScheme}: ${selector} drops its wash`)
      assert.equal(await get('#c-lines tr.selected .q-checkbox__bg', 'background-color', '::before'), system.HighlightText, `forced ${colorScheme}: marks follow a highlighted row`)
      assert.equal(await get('#c-lines-row td', 'border-bottom-width'), '1px', `forced ${colorScheme}: rows keep a real rule`)
      assert.equal(await get('#c-lines thead th', 'border-bottom-width'), '1px', `forced ${colorScheme}: headers keep a real rule`)
    } finally { await page.close() }
  }

  const forced = await mount(browser, 'qds-ui qds-variant-ink qds-theme-light', 'charcoal', { forcedColors: 'active' })
  try {
    await forced.evaluate(() => window.ink.set({ menu: true }))
    await forced.waitForSelector('.q-menu', { state: 'visible' })
    for (const selector of ['.q-menu', '#button', '#fill-primary', '#dark-card']) assert.equal((await read(forced, selector, ['border-image-source']))['border-image-source'], 'none', `forced colours replace the drawn edge of ${selector}`)
    for (const selector of ['.q-menu', '#button', '#fill-primary']) assert.ok(rgb((await read(forced, selector, ['border-top-color']))['border-top-color'])[3] === 1, `forced colours give ${selector} a system border`)
    const system = await forced.evaluate(() => { const probe = document.body.appendChild(document.createElement('i')); probe.style.cssText = 'color:CanvasText;forced-color-adjust:none'; const value = getComputedStyle(probe).color; probe.remove(); return value })
    for (const [selector, pseudo] of [['#field .q-field__control', '::before'], ['#check .q-checkbox__bg', '::before'], ['#tabs .q-tab--active', '::after'], ['#toggle-on .q-toggle__track', null]]) assert.equal((await read(forced, selector, ['background-color'], pseudo))['background-color'], system, `forced colours paint ${selector} in the system ink`)
    assert.equal((await read(forced, '.q-menu .q-item--active', ['forced-color-adjust']))['forced-color-adjust'], 'none', 'forced colours keep the current row as Highlight')
  } finally { await forced.close() }
  const crisp = await mount(browser, 'qds-ui qds-variant-ink qds-theme-light', 'charcoal', { contrast: 'more' })
  try {
    const frame = await read(crisp, '#dark-card', ['border-top-width', 'border-top-style'])
    assert.equal(`${frame['border-top-style']} ${frame['border-top-width']}`, 'solid 1px', 'increased contrast outlines sheets')
    const field = await read(crisp, '#field .q-field__control', ['outline-style'])
    assert.equal(field['outline-style'], 'solid', 'increased contrast outlines fields')
  } finally { await crisp.close() }
  const still = await mount(browser, 'qds-ui qds-variant-ink qds-theme-light', 'charcoal', { reducedMotion: 'reduce' })
  try {
    for (const [selector, pseudo] of [['#button', null], ['#flat', '::before'], ['#tabs .q-tab', '::after'], ['#check .q-checkbox__bg', '::after']]) {
      const { 'transition-property': property, 'transition-duration': duration } = await read(still, selector, ['transition-property', 'transition-duration'], pseudo)
      assert.ok(property === 'none' || duration === '0s', `reduced motion stills ${selector}${pseudo ?? ''}`)
    }
  } finally { await still.close() }
} finally { await browser.close() }

console.log(JSON.stringify({ observations: results.length, minimum: Math.min(...results.map((r) => r.contrast)), lowest: [...results].sort((a, b) => a.contrast - b.contrast).slice(0, 6) }, null, 2))
console.log(`Ink browser proof PASS: ${results.length} computed contrast observations across ${INKS.length} inks × light/dark, plus single-ink, pen-edge, shape, type-scope, focus, contrast, forced-colour and motion checks.`)
