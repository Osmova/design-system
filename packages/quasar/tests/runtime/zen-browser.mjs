// Computed-paint proof for the Zen pilot: real Quasar controls, the real
// compiled ODS bundle, and measured contrast. Nothing here is judged by eye and
// nothing here claims anything about physical e-paper hardware.
import assert from 'node:assert/strict'
import { inlineBundleBrowser } from './inline-bundle-browser.mjs'
import { contrast, mix } from './shadcn-fixtures.mjs'

const { chromium, assets } = inlineBundleBrowser('Zen')

const fixture = `body { margin: 24px; } #app { width: 560px; display: grid; gap: 24px; }
  .audit-grid { flex: 1 1 100%; min-width: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 8px; }
  .audit-stack { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; padding: 8px; }
  *, *::before, *::after { transition: none !important; animation: none !important; }`
const roles = ['primary', 'secondary', 'accent', 'positive', 'negative', 'warning', 'info']
const barRoles = [...roles, 'dark']
const barCompositions = ['header-transparent-toolbar', 'footer-transparent-toolbar', 'header-direct', 'header-toolbar', 'header-colored-toolbar', 'footer-direct', 'footer-toolbar', 'footer-colored-toolbar', 'footer-colored-tabs', 'toolbar', 'compact-bar', 'vertical-bar']
const designs = ['standard', 'flat', 'outline', 'unelevated', 'push']
const surfaceContainers = ['panel', 'toolbar', 'header', 'footer', 'bar', 'track', 'banner']
// Author-owned chrome paint: Zen must neither recolor the ink nor cover the fill.
const authorPaints = ['bg-grey-9 text-white', 'bg-black text-white', 'bg-grey-3 text-black']
// A clear shell is a transparent header or footer carrying only the author's ink.
const authorShells = ['header', 'footer', 'header-transparent', 'card', 'card-transparent', 'header-clear', 'footer-clear']
const actionRole = (index) => roles[(index + 1) % roles.length]

// Chrome serializes a resolved color-mix() as `color(srgb r g b / a)` with 0..1
// components, and everything else as rgb()/rgba() bytes. Both must land on the
// same 0..255 scale before any contrast number means anything.
const rgb = (value) => {
  const numbers = value.match(/[\d.]+/g)?.map(Number)
  assert.ok(numbers && numbers.length >= 3, `expected a resolved paint, got ${value}`)
  const scale = value.startsWith('color(') ? 255 : 1
  return [numbers[0] * scale, numbers[1] * scale, numbers[2] * scale, numbers[3] ?? 1]
}
const opaque = (value, context) => {
  const paint = rgb(value)
  assert.equal(paint[3], 1, `${context} must paint an opaque fill, got ${value}`)
  return paint
}
const paintContrast = (value, backdrop) => {
  const ink = rgb(value)
  return contrast(mix(ink, backdrop, ink[3]), backdrop)
}

async function mount(browser, bodyClass) {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 }, reducedMotion: 'reduce' })
  await page.setContent(`<style>${assets.quasarCss}</style><style>${assets.qds}</style><style>${fixture}</style>`
    + `<body class="${bodyClass}"><div id="app"></div></body>`)
  await page.addScriptTag({ content: assets.vue })
  await page.addScriptTag({ content: assets.quasar })
  await page.evaluate(({ roles, barRoles, barCompositions, barActions, designs, surfaceContainers, authorPaints, authorShells }) => {
    const { createApp, h, reactive, nextTick } = Vue
    const { QBanner, QKnob, QBtn, QBtnGroup, QBtnToggle, QInput, QTabs, QTab, QRouteTab, QToolbar, QMenu, QList, QItem, QItemSection, QSeparator, QToggle, QCheckbox, QRadio, QSlider, QRange, QPagination, QBar, QCard, QChip, QSelect, QExpansionItem, QTree, QRating, QDate, QTime, QColor, QStepper, QStep, QSplitter, QEditor, QUploader, QTable, QBadge, QLinearProgress } = Quasar
    const state = reactive({ value: 'Zen', tab: 'a', menu: false, menuDark: false, error: false })
    const svg = 'M0 0h24v24H0z'
    const tabs = (props, icons = false) => h(QTabs, { ...props, modelValue: state.tab, 'onUpdate:modelValue': (v) => { state.tab = v } },
      () => ['a', 'b', 'c'].map((name) => h(QTab, { name, label: icons ? undefined : `Tab ${name}`, icon: icons ? svg : undefined, 'aria-label': icons ? `Tab ${name}` : undefined, disable: name === 'c' })))
    const destinations = (id, iconOnly = false) => h(QList, { bordered: true, id }, () =>
      [true, false].map((active) => h(QItem, { active: active && !['list', 'drawer-list', 'mini-child'].includes(id), clickable: true,
        'aria-selected': id === 'list' ? String(active) : undefined,
        'aria-current': ['drawer-list', 'mini-child'].includes(id) && active ? 'page' : undefined,
        'data-current': String(active) }, () =>
        h(QItemSection, { avatar: iconOnly }, () => iconOnly
          ? h(Quasar.QIcon, { name: svg, 'aria-label': 'Destination' })
          : 'Destination'))))
    const chromeCases = barRoles.flatMap((role) => barCompositions.map((composition) => {
      const id = `${composition}-${role}`
      const tabsOwnFill = composition === 'footer-colored-tabs'
      const tray = tabs({ id: `tabs-${id}`, vertical: composition === 'vertical-bar',
        class: tabsOwnFill ? `bg-${role}` : undefined }, true)
      const button = h(QBtn, { id: `action-${id}`, label: 'Action', color: 'secondary' })
      const title = h(Quasar.QToolbarTitle, {}, () => 'Bar title')
      const fill = { id, class: `bg-${role}` }
      const neutralToolbar = (transparent = false) => h(QToolbar, {
        id: `nested-${id}`, class: transparent ? 'bg-transparent' : undefined,
      }, () => [title, button, tray])
      const coloredToolbar = () => h(QToolbar, fill, () => [title, button, tray])
      const shell = (kind, children, paint = fill) => h(kind, { ...paint, class: [`q-${kind}`, paint.class] }, children)
      switch (composition) {
        case 'header-direct': return shell('header', [title, button, tray])
        case 'header-transparent-toolbar': return shell('header', [neutralToolbar(true)])
        case 'header-toolbar': return shell('header', [neutralToolbar()])
        case 'header-colored-toolbar': return shell('header', [coloredToolbar()], {})
        case 'footer-direct': return shell('footer', [title, button, tray])
        case 'footer-transparent-toolbar': return shell('footer', [neutralToolbar(true)])
        case 'footer-toolbar': return shell('footer', [neutralToolbar()])
        case 'footer-colored-toolbar': return shell('footer', [coloredToolbar()], {})
        case 'footer-colored-tabs': return shell('footer', [tray], {})
        case 'toolbar': return coloredToolbar()
        case 'compact-bar':
        case 'vertical-bar': return h(QBar, fill, () => [title, button, tray])
      }
    }))
    const contractTabs = (vertical, route, fill) => h(QTabs, {
      vertical, class: fill, modelValue: 'current', 'onUpdate:modelValue': () => {},
      activeColor: 'accent', indicatorColor: 'secondary',
    }, () => ['current', 'next'].map((name) => h(route ? QRouteTab : QTab, {
      name, href: route ? `/${name}` : undefined, exact: route, label: name, icon: svg,
      'data-audit': `${route ? 'route' : 'tab'}-${vertical ? 'vertical' : 'horizontal'}-${name}`,
    })))
    const roleControls = (role, container) => {
      const controls = [
        ...designs.flatMap((design) => [undefined, role].map((color) => h(QBtn, {
          color, [design]: design !== 'standard', label: design, icon: svg,
          'data-audit': `button-${design}-${color ?? 'neutral'}`,
        }))),
        h(QBtn, { color: 'accent', class: 'ods-tonal', label: 'Tonal', 'data-audit': 'tonal-button' }),
        ...[true, false].flatMap((active) => [
          ...[false, true].map((filled) => h(QItem, {
            active, clickable: true, activeClass: 'text-accent', class: filled ? `bg-${role}` : undefined,
            'data-audit': `item-${filled ? 'filled' : 'neutral'}-${active}`,
          }, () => [
            h(QItemSection, { side: true }, () => h(Quasar.QIcon, { name: svg })),
            h(QItemSection, {}, () => ['Item', h(Quasar.QItemLabel, { caption: true }, () => 'Caption')]),
          ])),
          ...['neutral', 'outline', 'tonal', 'solid'].map((design) => h(QChip, {
            color: design === 'neutral' || design === 'outline' ? undefined : role,
            textColor: design === 'outline' ? 'accent' : undefined, outline: design === 'outline',
            class: design === 'solid' ? 'ods-solid' : undefined, selected: active,
            clickable: true, removable: true, icon: svg, label: 'Chip',
            'data-audit': `chip-${design}-${active}`,
          })),
          ...[QToggle, QCheckbox, QRadio].map((component) => h(component, {
            color: role, modelValue: active, val: true, keepColor: true, label: component.name,
            'data-audit': `${component.name}-${active}`,
          })),
        ]),
        ...[false, true].map(filled => h(QBtnToggle, {
          class: filled ? `bg-${role}` : undefined, color: 'accent', toggleColor: role, modelValue: 'on',
          options: ['on', 'off'].map((value) => ({ value, icon: svg, attrs: { 'aria-label': value, 'data-audit': `segment-${filled ? 'filled' : 'neutral'}-${value}` } })),
        })),
        ...designs.map((design) => h(QPagination, {
          'data-family': `pagination-${design}`, modelValue: 2, max: 3, color: role,
          activeColor: 'accent', activeDesign: design === 'standard' ? '' : design,
        })),
        ...['standard', 'outlined', 'filled', 'standout', 'borderless', 'ghost', 'readonly-borderless', 'error', 'standout-role'].map((design) =>
          h(QInput, {
            modelValue: 'Value', label: 'Input', prefix: 'Prefix', suffix: 'Suffix', hint: 'Hint',
            outlined: design === 'outlined' || design === 'error', error: design === 'error', errorMessage: 'Error',
            clearable: true, class: design === 'ghost' ? 'ods-field--ghost' : undefined,
            filled: design === 'filled', borderless: design === 'borderless' || design === 'readonly-borderless',
            readonly: design === 'readonly-borderless', standout: design === 'standout-role' ? `bg-${role} text-accent` : design === 'standout',
            'data-audit': `field-${design}`,
          })),
        h('div', { class: 'ods-field-group' }, [
          h(QInput, { modelValue: 'Value', label: 'Joined', borderless: true, 'data-audit': 'field-joined' }),
          h(QSelect, { options: ['Unit'], modelValue: 'Unit', outlined: true, 'data-audit': 'field-joined-select' }),
        ]),
        h(QInput, { type: 'textarea', modelValue: 'Text', outlined: true, 'data-audit': 'field-textarea' }),
        h(QSelect, { options: ['Value'], modelValue: 'Value', borderless: true, 'data-audit': 'field-select' }),
        h('span', { 'data-audit': 'copy' }, 'Surface copy'),
        h(QBanner, { class: `bg-${['positive', 'negative', 'warning', 'info'][barRoles.indexOf(role) % 4]}` }, () => h('div', { class: 'audit-grid' }, [
          h('span', { 'data-audit': 'wash-copy' }, 'Nested wash'),
          h(QBtn, { flat: true, label: 'Wash action', 'data-audit': 'wash-button' }),
          h(QCheckbox, { modelValue: false, label: 'Wash check', 'data-audit': 'wash-check' }),
          h(QInput, { modelValue: 'Value', label: 'Wash field', borderless: true, 'data-audit': 'field-wash' }),
          h(QRating, { modelValue: 2, max: 3, icon: svg, 'data-audit': 'wash-rating' }),
          h(QKnob, { modelValue: 40, showValue: true, size: '3rem', 'data-audit': 'wash-knob' }),
        ])),
        h(QRating, { modelValue: 2, max: 3, icon: svg, 'data-audit': 'rating' }),
        h(QKnob, { modelValue: 40, showValue: true, size: '3rem', 'data-audit': 'knob' }),
        h(QSlider, { modelValue: 40, style: 'width:160px', 'data-audit': 'slider' }),
      ]
      const props = { 'data-audit-surface': `${container}-${role}`, class: `bg-${role}` }
      const trays = [false, true].flatMap((vertical) => [false, true].map((route) => contractTabs(vertical, route)))
      if (container === 'track') return h('div', { 'data-audit-surface': `track-${role}`, class: 'audit-stack' },
        [false, true].flatMap((vertical) => [false, true].map((route) => contractTabs(vertical, route, props.class))))
      const grid = () => h('div', { class: 'audit-grid' }, controls.concat(trays))
      if (container === 'toolbar') return h(QToolbar, props, grid)
      if (container === 'bar') return h(QBar, { ...props, style: 'height:auto' }, grid)
      if (container === 'banner') return h(QBanner, props, grid)
      return h('section', { ...props, class: [props.class, container === 'panel' ? undefined : `q-${container}`] }, [grid()])
    }
    const rows = ['One', 'Two', 'Three'].map((name) => ({ name, value: 1 }))
    const columns = [{ name: 'name', label: 'Name', field: 'name', align: 'left' }, { name: 'value', label: 'Value', field: 'value' }]
    const dataTables = () => [
      h(QTable, { id: 'data-table', title: 'Records', rows, columns, rowKey: 'name', selection: 'multiple', selected: rows.slice(0, 1) }),
      h(QTable, { id: 'plain-table', title: 'Records', rows, columns, rowKey: 'name' }),
      h(QTable, { id: 'dense-table', title: 'Records', rows, columns, rowKey: 'name', dense: true }),
      h(QTable, { id: 'cell-table', rows, columns, rowKey: 'name', separator: 'cell' }),
      ...barRoles.map((role) => h(QCard, { id: `table-card-${role}`, class: `bg-${role}` }, () => h(QTable, { rows, columns, rowKey: 'name' }))),
    ]
    const app = createApp({ setup: () => () => [
      h('div', { style: 'display:flex;gap:16px;flex-wrap:wrap' }, [
        h(QBtn, { id: 'button', label: 'Action' }),
        h(QBtn, { id: 'disabled', label: 'Disabled', disable: true }),
        ...roles.map((role) => h(QBtn, { id: `fill-${role}`, class: 'role-fill', label: role, color: role })),
      ]),
      h(QInput, { id: 'field', modelValue: state.value, 'onUpdate:modelValue': (v) => { state.value = v },
        label: 'Reading label', outlined: true, hint: 'Zen help', error: state.error, errorMessage: 'Zen error' }),
      tabs({ id: 'tabs' }),
      h(QBtnToggle, { id: 'segments', modelValue: 'a', options: [
        { label: 'Segment A', value: 'a' }, { label: 'Segment B', value: 'b' },
      ] }),
      h(QBtn, { id: 'anchor', label: 'Menu', onClick: () => { state.menu = true } }, () => h(QMenu, {
        id: 'menu', noParentEvent: true, modelValue: state.menu, 'onUpdate:modelValue': (v) => { state.menu = v }, transitionDuration: 0,
      }, () => h(QList, {}, () => [
        h(QItem, { id: 'item', clickable: true, active: true }, () => h(QItemSection, {}, () => 'Zen item')),
        h(QSeparator, { id: 'separator' }),
        h(QItem, { clickable: true }, () => h(QItemSection, {}, () => h(Quasar.QItemLabel, { caption: true }, () => 'Caption'))),
      ]))),
      h('div', { style: 'display:flex;gap:16px;align-items:center;padding-top:32px' }, [
        h(QToggle, { id: 'toggle-on', modelValue: true, label: 'On' }),
        h(QToggle, { id: 'toggle-off', modelValue: false, label: 'Off' }),
        h(QCheckbox, { id: 'check-off', modelValue: false, label: 'Unchecked' }),
        h(QCheckbox, { id: 'check-on', modelValue: true, label: 'Checked' }),
        h(QSlider, { id: 'slider', modelValue: 40, labelAlways: true, style: 'width:160px' }),
      ]),
      h('div', { style: 'display:flex;gap:16px;align-items:center' }, [
        h(QSlider, { id: 'slider-reverse', reverse: true, modelValue: 40, style: 'width:80px' }),
        h(QSlider, { id: 'slider-vertical', vertical: true, modelValue: 40, style: 'height:60px' }),
        h(QSlider, { id: 'slider-vertical-reverse', vertical: true, reverse: true, modelValue: 40, style: 'height:60px' }),
        h('div', { id: 'accent-override', style: '--ods-color-accent:#1d4ed8' }, [h(QSlider, { id: 'slider-override', modelValue: 40, style: 'width:80px' }), h(QToggle, { id: 'toggle-override', modelValue: true, label: 'Nested' })]),
        h(QRange, { id: 'range', modelValue: { min: 25, max: 75 }, style: 'width:80px' }),
      ]),
      h('div', { style: 'display:flex;flex-wrap:wrap' }, roles.map((role) =>
        h(QToggle, { id: `toggle-${role}`, modelValue: true, color: role, label: role }))),
      ...roles.map((color) => h('div', { style: 'display:flex;gap:10px;align-items:center' }, [
        h(QCheckbox, { id: `checked-${color}`, color, modelValue: true }),
        h(QCheckbox, { id: `mixed-${color}`, color, modelValue: null }),
        h(QCheckbox, { id: `unchecked-${color}`, color, keepColor: true, modelValue: false }),
        h(QCheckbox, { id: `custom-check-${color}`, color, checkedIcon: svg, modelValue: true }),
        h(QCheckbox, { id: `custom-check-mixed-${color}`, color, indeterminateIcon: 'M0 10h24v4H0z', modelValue: null }),
        h(QCheckbox, { id: `custom-check-off-${color}`, color, keepColor: true, uncheckedIcon: svg, modelValue: false }),
        h(QRadio, { id: `radio-${color}`, color, modelValue: true, val: true }),
        h(QRadio, { id: `radio-off-${color}`, color, keepColor: true, modelValue: false, val: true }),
        h(QRadio, { id: `custom-radio-${color}`, color, checkedIcon: svg, modelValue: true, val: true }),
        h(QRadio, { id: `custom-radio-off-${color}`, color, keepColor: true, uncheckedIcon: svg, modelValue: false, val: true }),
        h(QToggle, { id: `switch-icon-${color}`, color, iconColor: color, icon: svg, modelValue: true }),
        h(QToggle, { id: `switch-off-${color}`, color, keepColor: true, icon: svg, modelValue: false }),
        h(QToggle, { id: `switch-mixed-${color}`, color, keepColor: true, icon: svg, modelValue: null }),
        h(QSlider, { id: `slider-${color}`, color, modelValue: 40 }),
        h(QRange, { id: `range-${color}`, color, modelValue: { min: 25, max: 75 } }),
      ])),
      tabs({ id: 'accent-tabs', class: 'bg-accent text-white' }),
      h('div', { id: 'accent-wrapper', class: 'bg-accent' }, [tabs({ id: 'wrapped-tabs' })]),
      ...roles.map((role, index) => h(QToolbar, { id: `bar-${role}`, class: `bg-${role}` }, () => [
        h(QBtn, { id: `bar-fill-${role}`, color: barActions[index], label: 'Action' }),
        h('div', {}, [tabs({ id: `bar-tabs-${role}` })]),
        h(QBtnGroup, { id: `bar-group-${role}`, flat: true }, () => h(QBtn, { label: 'Group', flat: true })),
      ])),
      h(QBtnToggle, { id: 'icon-segments', modelValue: 'a', dense: true, options: [
        { icon: 'M0 0h24v24H0z', value: 'a', attrs: { 'aria-label': 'Square' } },
        { icon: 'M12 0l12 24H0z', value: 'b', attrs: { 'aria-label': 'Triangle' } },
      ] }),
      ...['flat', 'outline'].map((style) => h(QBtnGroup, { id: `group-${style}`, [style]: true },
        () => ['Previous', 'Next'].map((label) => h(QBtn, { label, [style]: true })))),
      h('header', { id: 'neutral-header', class: 'q-header' }, [
        h(QToolbar, { id: 'neutral-header-toolbar' }, () => [h(Quasar.QToolbarTitle, {}, () => 'Toolbar'), tabs({ id: 'header-tabs' }, true)]),
      ]),
      h('header', { id: 'neutral-direct-header', class: 'q-header' }, [tabs({ id: 'header-direct-tabs' }, true)]),
      h('footer', { id: 'neutral-footer', class: 'q-footer' }, [tabs({ id: 'footer-tabs' }, true)]),
      h('footer', { id: 'neutral-footer-toolbar', class: 'q-footer' }, [
        h(QToolbar, { id: 'neutral-footer-toolbar-inner' }, () => [tabs({ id: 'footer-nested-tabs' }, true)]),
      ]),
      h(QToolbar, { id: 'neutral-toolbar' }, () => [tabs({ id: 'toolbar-tabs' }, true)]),
      h(QBar, { id: 'neutral-bar' }, () => [tabs({ id: 'bar-tabs' }, true)]),
      h(QBar, { id: 'native-dark-bar', dark: true }, () => [tabs({ id: 'native-dark-tabs' }, true)]),
      h('header', { id: 'outer-mixed-header', class: 'q-header bg-accent' }, [
        h(QToolbar, { id: 'inner-mixed-toolbar', class: 'bg-dark' }, () => [tabs({ id: 'mixed-tabs' }, true)]),
        h(QBar, { id: 'inner-neutral-bar' }, () => [tabs({ id: 'neutral-reset-tabs' }, true)]),
      ]),
      ...chromeCases,
      h(QToolbar, { id: 'transparent-toolbar', class: 'bg-transparent' }, () => [
        h(Quasar.QToolbarTitle, {}, () => 'Transparent toolbar'), tabs({ id: 'transparent-toolbar-tabs' }, true),
      ]),
      h('header', { id: 'transparent-header', class: 'q-header bg-transparent' }, [
        h(QToolbar, { id: 'transparent-header-toolbar', class: 'bg-transparent' }, () => tabs({ id: 'transparent-header-tabs' }, true)),
      ]),
      h(QBar, { id: 'transparent-dark-bar', dark: true, class: 'bg-transparent' }, () => tabs({ id: 'transparent-dark-bar-tabs' }, true)),
      ...barRoles.flatMap((role) => surfaceContainers.map((container) => roleControls(role, container))),
      ...authorPaints.flatMap((paint, index) => authorShells.map((shell) => {
        const id = `author-${shell}-${index}`
        const [tag, mode] = shell.split('-')
        const toolbar = h(QToolbar, { class: mode === 'transparent' ? 'bg-transparent' : undefined }, () => [
          h(Quasar.QToolbarTitle, {}, () => 'Author title'), h(QBtn, { id: `${id}-action`, flat: true, label: 'Action' }),
        ])
        const shellPaint = mode === 'clear' ? `bg-transparent ${paint.split(' ')[1]}` : paint
        return tag === 'card' ? h(QCard, { id, class: shellPaint }, () => toolbar) : h(tag, { id, class: `q-${tag} ${shellPaint}` }, [toolbar])
      })),
      h(QKnob, { id: 'knob', modelValue: 40, showValue: true, size: '3rem' }),
      destinations('list'),
      h('aside', { id: 'drawer', class: 'q-drawer q-drawer--bordered q-drawer--left' }, [destinations('drawer-list')]),
      h('aside', { id: 'mini-drawer', class: 'q-drawer q-drawer--mini q-drawer--bordered q-drawer--left' }, [
        destinations('mini-list', true),
        h(QExpansionItem, { id: 'mini-parent', icon: svg }, () => destinations('mini-child', true)),
      ]),
      h(QTree, { id: 'tree', nodes: [{ label: 'Current', id: 'now' }, { label: 'Other', id: 'other' }], nodeKey: 'id', selected: 'now', 'onUpdate:selected': () => {} }),
      ...designs.map((design) => h(QPagination, { id: `pagination-${design}`, modelValue: 2, max: 3, activeDesign: design === 'standard' ? '' : design, activeColor: 'accent' })),
      h(QPagination, { id: 'pagination-input', modelValue: 2, max: 3, input: true }),
      h(QBtn, { id: 'outline-button', label: 'Outline', outline: true }),
      h(QBtn, { id: 'flat-button', label: 'Flat', flat: true }),
      h(QBtn, { id: 'tonal-button', label: 'Tonal', class: 'ods-tonal', color: 'accent' }),
      h(QBtnGroup, { id: 'standard-group' }, () => h(QBtn, { label: 'Standard' })),
      h(QBtnGroup, { id: 'push-group', push: true }, () => h(QBtn, { label: 'Push', push: true })),
      h(QBtnGroup, { id: 'unelevated-group', unelevated: true }, () => h(QBtn, { label: 'Unelevated', unelevated: true })),
      h(QChip, { id: 'chip', clickable: true, label: 'Chip' }),
      h(QChip, { id: 'outline-chip', outline: true, clickable: true, label: 'Outline' }),
      h(QChip, { id: 'solid-chip', class: 'ods-solid', color: 'accent', clickable: true, label: 'Solid' }),
      h('div', { id: 'field-group', class: 'ods-field-group' }, [
        h(QInput, { modelValue: 'Joined', label: 'Input', outlined: true }),
        h(QSelect, { modelValue: 'Joined', options: ['Joined'], outlined: true }),
        h(QBtn, { label: 'Go' }),
      ]),
      ...['filled', 'standout', 'borderless', 'readonly'].map((design) =>
        h('div', { 'data-edge-field': design }, [h(QInput, { modelValue: 'Value', [design]: true })])),
      h('div', { 'data-edge-field': 'textarea' }, [h(QInput, { type: 'textarea', modelValue: 'Note', outlined: true })]),
      h('div', { class: 'ods-option-group--card' }, h(QRadio, { id: 'option-card', class: 'ods-active', modelValue: true, val: true })),
      h(QCard, { id: 'card', bordered: true }, () => 'Card'),
      ...[
        ['date', QDate, { modelValue: '2026/11/24' }], ['time', QTime, { modelValue: '12:00' }],
        ['color-picker', QColor, { modelValue: '#e2907f' }], ['editor', QEditor, { modelValue: 'Text' }],
        ['splitter', QSplitter, { modelValue: 50 }], ['uploader', QUploader, {}],
        ['stepper', QStepper, { modelValue: 'step' }], ['table', QTable, { rows: [], columns: [] }],
      ].map(([id, component, props]) => h('div', { id: `frame-${id}` }, [h(component, props,
        id === 'stepper' ? () => h(QStep, { name: 'step', title: 'Step' }) : undefined)])),
      ...roles.flatMap((color) => [
        h(QRating, { id: `rating-${color}`, colorSelected: color, modelValue: 2, max: 3, icon: svg }),
        h(QBtnToggle, { id: `segment-${color}`, modelValue: 'a', toggleColor: color, dense: true, options: [
          { icon: svg, value: 'a', attrs: { 'aria-label': 'Square' } },
          { icon: 'M12 0l12 24H0z', value: 'b', attrs: { 'aria-label': 'Triangle' } },
        ] }),
      ]),
      h('div', { id: 'glass', class: 'ods-glass' }, 'Solid Zen surface'),
      h(QBtn, { id: 'palette-pale', color: 'grey-3', textColor: 'black', label: 'Pale' }),
      h(QBtn, { id: 'palette-strong', color: 'teal-7', label: 'Teal' }),
      h(QBtnGroup, { id: 'filled-group' }, () => ['One', 'Two'].map((label) => h(QBtn, { label, color: 'primary' }))),
      h(QBtnGroup, { id: 'filled-unelevated-group', unelevated: true }, () => ['One', 'Two'].map((label) => h(QBtn, { label, color: 'primary', unelevated: true }))),
      h('aside', { id: 'painted-drawer', class: 'q-drawer bg-primary', style: 'position:static' }, [
        h(QExpansionItem, { id: 'painted-self', icon: svg, label: 'Self', headerClass: 'q-item--active' }, () => h(QItem, { clickable: true }, () => 'Child')),
      ]),
      ...[['shrink', h(QToolbar, {}, () => 'Bar')], ['expand', h(QToolbar, {}, () => 'Bar')], ['card', h(QCard, {}, () => h(QToolbar, {}, () => 'Bar'))]].map(([id, content]) =>
        h('div', { id: `sticky-${id}`, class: `q-page-sticky row q-page-sticky--${id === 'expand' ? 'expand' : 'shrink'}` }, id === 'expand' ? [content] : [h('div', {}, [content])])),
      h('div', { style: 'width:300px' }, [h(QCard, { id: 'local-dark', dark: true }, () => [h(QBtn, { label: 'In' }), h(QBar, { dark: true }, () => 'Bar')])]),
      h(QBtn, { label: 'Dark menu' }, () => h(QMenu, { id: 'menu-dark', dark: true, noParentEvent: true, modelValue: state.menuDark, 'onUpdate:modelValue': (v) => { state.menuDark = v }, transitionDuration: 0 },
        () => [h(QItem, { clickable: true, dark: true }, () => h(QItemSection, {}, () => 'Dark item')), h(QList, { id: 'menu-dark-list', dark: true }, () => h(QItem, { clickable: true }, () => 'Listed')), h(QToggle, { id: 'menu-dark-switch', modelValue: true }), h(QCard, { id: 'menu-dark-card', class: 'bg-primary' }, () => h(QToggle, { modelValue: true }))])),
      h('footer', { id: 'accent-dock', class: 'q-footer' }, [tabs({ activeColor: 'accent', indicatorColor: 'info' }, true)]),
      tabs({ id: 'ink-tabs', class: 'ods-tabs--ink' }),
      tabs({ id: 'icon-tabs' }, true),
      h(QTabs, { id: 'slot-tabs', modelValue: 'a' }, () => ['a', 'b'].map((name) => h(QTab, { name, 'aria-label': name }, () => h('i', {}, '•')))),
      h(QCard, { class: 'bg-primary' }, () => h(Quasar.QCardSection, { id: 'soft-header', class: 'ods-card__header--accent' }, () => [h(QToggle, { modelValue: true, label: 'On' }), h(QLinearProgress, { value: 0.6 })])),
      h(QCard, {}, () => h(Quasar.QCardSection, { id: 'role-header', class: 'ods-card__header--accent bg-primary' }, () => 'Header')),
      h(QCard, {}, () => h(QTable, { id: 'dark-table', dark: true, rows, columns, rowKey: 'name' })),
      ...dataTables(),
      h('div', { style: 'display:grid;gap:8px' }, ['page', 'brand', 'header', 'info', 'positive', 'warning', 'negative'].map((wash) => {
        const marks = () => h(QItem, { 'data-marks': wash }, () => h(QItemSection, {}, () => [h(QToggle, { modelValue: true, label: 'On' }), h(QSlider, { modelValue: 40 })]))
        if (wash === 'header') return h(QCard, {}, () => h(Quasar.QCardSection, { class: 'ods-card__header--accent' }, marks))
        return ['page', 'brand'].includes(wash) ? h('div', { class: wash === 'brand' ? 'ods-surface-brand' : undefined }, [marks()]) : h(QBanner, { class: `bg-${wash}` }, marks)
      })),
      h('div', { style: 'display:flex;gap:40px' }, ['accent', undefined].map((textColor) => h(QBtn, { label: 'Badge' }, () => h(QBadge, { id: `badge-${textColor ?? 'auto'}`, floating: true, textColor }, () => '3')))),
      ...['none', ...barRoles].map((role) => h('div', { 'data-progress': role, class: role === 'none' ? undefined : `bg-${role}`, style: 'padding:8px' }, [h(QLinearProgress, { value: 0.4 })])),
      h(QList, { id: 'separator-list', bordered: true, separator: true }, () => [1, 2, 3, 4].map((index) => h(QItem, { clickable: true, active: index === 2 }, () => `Row ${index}`))),
      h(QList, { id: 'virtual-list', separator: true }, () => h('div', { class: 'q-virtual-scroll__content' }, [1, 2].map((index) => h(QItem, {}, () => `Row ${index}`)))),
      h(QList, { id: 'expansion-list', separator: true }, () => [undefined, undefined, 'ods-card', 'ods-card'].map((kind) => h(QExpansionItem, { label: 'Expand', class: kind }))),
      h(QUploader, { id: 'uploader-files', ref: (node) => { window.zenUploader = node } }),
    ] })
    app.use(Quasar)
    app.mount('#app')
    window.zen = { state, async set(values) { Object.assign(state, values); await nextTick() }, dispose() { app.unmount() },
      async notify() {
        const dismiss = [...['positive', 'negative', 'warning', 'info'].map((type) => ['type', type]), ...barRoles.map((color) => ['color', color])]
          .map(([key, value]) => Quasar.Notify.create({
            [key]: value, timeout: 0, group: false, position: 'top-right', icon: svg, html: true,
            message: '<span data-audit="copy">Saved</span>', attrs: { 'data-audit-surface': `notify-${key}-${value}` },
            actions: [{ label: 'Undo', 'data-audit': 'notify-action' }],
          }))
        await nextTick()
        window.zen.dismiss = () => dismiss.forEach((close) => close())
      },
    }
    window.zenLayers = (node) => {
      const paints = []
      for (; node; node = node.parentElement) paints.unshift(getComputedStyle(node).backgroundColor)
      return paints
    }
    // The paint under an outward ring, sampled mid-side; a side touching a neighbouring control is left out, so callers require two.
    window.zenRing = (element) => {
      const style = getComputedStyle(element)
      const offset = parseFloat(style.outlineOffset)
      const width = parseFloat(style.outlineWidth)
      if (offset + width <= 0) return Array(4).fill(window.zenLayers(element))
      element.scrollIntoView({ block: 'center', inline: 'center' })
      const box = element.getBoundingClientRect()
      const reach = offset + width / 2
      const sides = []
      for (const [x, y] of [[box.left + box.width / 2, box.top - reach], [box.right + reach, box.top + box.height / 2],
        [box.left + box.width / 2, box.bottom + reach], [box.left - reach, box.top + box.height / 2]]) {
        const stack = document.elementsFromPoint(x, y).filter((hit) => !element.contains(hit))
        if (!stack.length || stack.some((hit) => !hit.contains(element))) continue
        // The body paint propagates to the canvas, including its margin.
        sides.push([getComputedStyle(document.body).backgroundColor, ...stack.reverse().map((hit) => getComputedStyle(hit).backgroundColor)])
      }
      return sides
    }
  }, { roles, barRoles, barCompositions, designs, surfaceContainers, authorPaints, authorShells, barActions: roles.map((_, index) => actionRole(index)) })
  return page
}

const read = (page, selector, properties, pseudo) => page.evaluate(([target, names, pseudo]) => {
  const element = document.querySelector(target)
  if (!element) return null
  const computed = getComputedStyle(element, pseudo)
  return Object.fromEntries(names.map((name) => [name, computed.getPropertyValue(name)]))
}, [selector, properties, pseudo])

const PAINT = ['color', 'background-color', 'border-top-width', 'border-top-color', 'border-top-style', 'box-shadow', 'outline-width', 'outline-color', 'font-weight']

async function observe(page) {
  await page.evaluate(() => window.zen.set({ menu: true }))
  await page.waitForSelector('.q-menu', { state: 'visible' })
  const samples = {}
  for (const [name, selector] of [
    ['button', '#button'], ['filled', '#fill-primary'], ['disabled', '#disabled'],
    ['field', '.q-field__control'], ['tabsTrack', '.q-tabs'],
    ['tabActive', '.q-tab--active'], ['tabIdle', '.q-tab:not(.q-tab--active)'],
    ['segmentActive', '#segments [aria-pressed="true"]'], ['segmentIdle', '#segments [aria-pressed="false"]'],
    ['menu', '.q-menu'], ['menuItem', '.q-menu .q-item--active'],
  ]) samples[name] = await read(page, selector, PAINT)
  samples.menuMark = await read(page, '.q-menu .q-item--active', ['content', 'display', 'border-bottom-width', 'border-bottom-style', 'border-bottom-color'], '::after')
  samples.menuCaption = await read(page, '.q-menu .q-item__label--caption', ['color'])
  samples.menuGlass = await read(page, '.q-menu', ['backdrop-filter'])
  samples.activeLabel = await read(page, '.q-tab--active .q-tab__label', ['font-weight'])
  samples.idleLabel = await read(page, '.q-tab:not(.q-tab--active) .q-tab__label', ['font-weight'])
  samples.indicator = await read(page, '.q-tab--active .q-tab__indicator', ['display', 'height', 'width', 'background-color', 'opacity'])
  samples.activeTabWidth = await page.evaluate(() => document.querySelector('.q-tab--active').getBoundingClientRect().width)
  for (const [name, selector] of [['toggleOn', '#toggle-on .q-toggle__track'], ['toggleOff', '#toggle-off .q-toggle__track'],
    ['checkOff', '#check-off .q-checkbox__bg'], ['checkOn', '#check-on .q-checkbox__bg'], ['bubble', '.q-slider__text-container'], ['bubbleText', '.q-slider__text']]) {
    samples[name] = await read(page, selector, PAINT)
  }
  samples.glyphOn = await page.evaluate(() => getComputedStyle(document.querySelector('#toggle-on .q-toggle__track'), '::before').borderInlineStartColor)
  samples.glyphOff = await page.evaluate(() => getComputedStyle(document.querySelector('#toggle-off .q-toggle__track'), '::after').borderTopColor)
  samples.fieldAfter = await page.evaluate(() => getComputedStyle(document.querySelector('.q-field__control'), '::after').content)
  samples.page = await read(page, 'body', ['background-color', 'color'])
  await page.evaluate(() => window.zen.set({ menu: false }))
  return samples
}

const results = []
const record = (scheme, label, ratio, minimum) => {
  results.push({ scheme, label, contrast: Number(ratio.toFixed(3)), minimum })
  assert.ok(ratio >= minimum, `${scheme} ${label}: computed contrast ${ratio.toFixed(3)} < ${minimum}`)
}

// At rest a selected part is a raised key, shown by an outset shadow; increased contrast and forced colours add a drawn mark.
const layers = (shadow) => shadow === 'none' ? [] : shadow.split(/,(?![^(]*\))/).filter((layer) => !/rgba\(0, 0, 0, 0\)/.test(layer))
const raised = (shadow) => layers(shadow).some((layer) => !layer.includes('inset'))

async function verifyIconSegments(page, scheme, group = '#icon-segments', marks = false) {
  const selected = `${group} [aria-pressed="true"]`
  const idle = `${group} [aria-pressed="false"]`
  const properties = ['content', 'width', 'border-bottom-width', 'border-bottom-style', 'border-bottom-color']
  assert.equal(await page.locator(`${selected} .q-icon svg`).count(), 1)
  assert.equal(await page.locator(`${idle} .q-icon svg`).count(), 1)
  const mark = await read(page, selected, properties, '::after')
  if (!marks) {
    const [on, off] = await Promise.all([selected, idle].map((selector) => read(page, selector, ['box-shadow', 'background-color', 'color'])))
    // An icon has no weight to show, so its 3:1 mark is drawn in every mode.
    assert.ok(mark.content === '""' && mark['border-bottom-style'] === 'solid' && parseFloat(mark['border-bottom-width']) >= 2)
    record(scheme, `${selected} mark`, paintContrast(mark['border-bottom-color'], opaque(on['background-color'], selected)), 3)
    assert.equal((await read(page, idle, ['content'], '::after')).content, 'none')
    if (!scheme.startsWith('reading')) assert.ok(raised(on['box-shadow']), `${scheme} selected icon is a raised key`)
    assert.ok(!raised(off['box-shadow']), `${scheme} idle icon stays flat`)
    assert.notDeepEqual(rgb(on['background-color']), rgb(off['background-color']), `${scheme} selected icon has its own face`)
    for (const [selector, paint] of [[selected, on], [idle, off]]) record(scheme, `${selector} icon`, paintContrast(paint.color, await surface(page, selector)), 4.5)
    return
  }
  assert.equal(mark.content, '""', `${scheme} selected icon needs a persistent mark`)
  assert.equal(mark['border-bottom-style'], 'solid')
  assert.ok(parseFloat(mark.width) > 0 && parseFloat(mark['border-bottom-width']) >= 2)
  assert.equal((await read(page, idle, ['content'], '::after')).content, 'none')
  for (const selector of [selected, group]) {
    const { 'background-color': background } = await read(page, selector, ['background-color'])
    record(scheme, `icon selection mark against ${selector}`, paintContrast(
      mark['border-bottom-color'], opaque(background, selector),
    ), 3)
  }
}

async function verifyRoleSwitches(page, scheme, marks = false) {
  const canvas = opaque((await read(page, 'body', ['background-color']))['background-color'], scheme)
  for (const role of roles) {
    const selector = `#toggle-${role}[aria-checked="true"] .q-toggle__track`
    const track = await read(page, selector, ['background-color', 'opacity'])
    assert.equal(track.opacity, '1')
    const fill = opaque(track['background-color'], `${scheme} ${role} switch`)
    const roleFace = await read(page, `#fill-${role}`, ['background-color'])
    assert.deepEqual(fill, opaque(roleFace['background-color'], role))
    record(scheme, `${role} switch track vs page`, contrast(fill, canvas), 3)
    const glyph = await read(page, selector, ['content', 'border-inline-start-color', 'border-inline-start-width', 'border-inline-start-style'], '::before')
    if (!marks) {
      assert.equal(glyph.content, 'none', `${scheme} ${role} switch reads by its fill and thumb`)
      continue
    }
    assert.ok(parseFloat(glyph['border-inline-start-width']) >= 2)
    assert.equal(glyph['border-inline-start-style'], 'solid')
    record(scheme, `${role} switch on glyph`, contrast(opaque(glyph['border-inline-start-color'], role), fill), 3)
  }
}

async function verifyBarTabs(page, scheme) {
  for (const [tabs, bar] of [
    ['#accent-tabs', '#accent-tabs'], ['#wrapped-tabs', '#accent-wrapper'],
    ...roles.map((role) => [`#bar-tabs-${role}`, `#bar-${role}`]),
  ]) {
    const fill = opaque((await read(page, bar, ['background-color']))['background-color'], bar)
    if (tabs !== bar) assert.equal(rgb((await read(page, tabs, ['background-color']))['background-color'])[3], 0)
    for (const selected of [true, false]) {
      const selector = `${tabs} [aria-selected="${selected}"]:not(.disabled)`
      const tab = await read(page, selector, ['color', 'opacity', 'background-color'])
      assert.equal(tab.opacity, '1', `${scheme} ${tabs} enabled tab opacity`)
      assert.equal(rgb(tab['background-color'])[3], 0)
      record(scheme, `${tabs} ${selected ? 'active' : 'inactive'} label`, contrast(opaque(tab.color, selector), fill), 4.5)
    }
    const active = `${tabs} .q-tab--active`
    const activeMark = await read(page, `${active} .q-tab__indicator`, ['background-color'])
    record(scheme, `${tabs} active underline`, contrast(opaque(activeMark['background-color'], tabs), fill), 3)
    await page.locator(active).focus()
    const focus = await read(page, active, ['outline-width', 'outline-style', 'outline-color'])
    assert.ok(parseFloat(focus['outline-width']) >= 1 && focus['outline-style'] === 'solid', `${scheme} ${tabs} focus ring`)
    record(scheme, `${tabs} focus ring`, paintContrast(focus['outline-color'], fill), 3)
    const disabled = await read(page, `${tabs} .q-tab.disabled`, ['opacity'])
    assert.ok(Number(disabled.opacity) < 1, `${scheme} ${tabs} disabled tab stays muted`)
  }
}

async function surface(page, selector) {
  return locatorSurface(page.locator(selector))
}

async function locatorSurface(locator) {
  const layers = await locator.evaluate((element) => {
    const layers = []
    for (let node = element; node; node = node.parentElement) layers.unshift(getComputedStyle(node).backgroundColor)
    return layers
  })
  return layers.map(rgb).reduce((behind, face) => mix(face, behind, face[3]), [255, 255, 255]).slice(0, 3)
}

async function verifyRoleSelection(page, scheme, forced, marks = false) {
  const canvas = await surface(page, 'body')
  for (const role of roles) {
    await verifyIconSegments(page, scheme, `#segment-${role}`, marks)
    const rating = `#rating-${role}`
    const currentRating = `${rating} [aria-checked="true"] .q-rating__icon`
    const idleRating = `${rating} .q-rating__icon:not(.q-rating__icon--active)`
    for (const selector of [currentRating, idleRating]) {
      const icon = await read(page, selector, ['color', 'opacity'])
      assert.equal(icon.opacity, '1')
      record(scheme, `${selector} icon`, paintContrast(icon.color, canvas), 3)
    }
    const ratingMark = await read(page, currentRating, ['content', 'border-bottom-color', 'border-bottom-width'], '::after')
    assert.equal(ratingMark.content, '""')
    assert.ok(parseFloat(ratingMark['border-bottom-width']) >= 2)
    record(scheme, `${role} rating mark`, paintContrast(ratingMark['border-bottom-color'], canvas), 3)
    assert.equal((await read(page, idleRating, ['content'], '::after')).content, 'none')
    const roleFill = await surface(page, `#fill-${role}`)
    for (const [id, part, glyph, ink] of [
      ['checked', '.q-checkbox__bg', '.q-checkbox__truthy', 'stroke'],
      ['mixed', '.q-checkbox__bg', '.q-checkbox__indet', 'fill'],
    ]) {
      const selector = `#${id}-${role} ${part}`
      const fill = await surface(page, selector)
      if (!forced) assert.deepEqual(fill, roleFill, `${scheme} ${id} ${role} uses the role fill`)
      const mark = await read(page, `${selector} ${glyph}`, [ink, 'opacity'])
      assert.equal(mark.opacity, '1')
      record(scheme, `${id} ${role} face`, contrast(fill, canvas), 3)
      record(scheme, `${id} ${role} glyph`, paintContrast(mark[ink], fill), 3)
    }
    const well = `#radio-${role} .q-radio__bg`
    const dot = await read(page, `${well} .q-radio__check`, ['fill', 'transform'])
    assert.doesNotMatch(dot.transform, /^matrix\(0,/)
    const radioFill = await surface(page, well)
    if (!forced) assert.deepEqual(rgb(dot.fill).slice(0, 3), roleFill, `${scheme} radio ${role} uses the role fill`)
    record(scheme, `${role} radio dot`, paintContrast(dot.fill, radioFill), 3)
    record(scheme, `${role} radio ring`, paintContrast((await read(page, well, ['border-top-color']))['border-top-color'], radioFill), 3)

    for (const id of ['custom-check', 'custom-check-mixed', 'custom-check-off', 'custom-radio', 'custom-radio-off']) {
      const selector = `#${id}-${role} .q-icon svg`
      const { fill } = await read(page, selector, ['fill'])
      record(scheme, `${id} ${role} SVG`, paintContrast(fill, await surface(page, selector)), 3)
    }
    for (const [id, part] of [['unchecked', '.q-checkbox__bg'], ['radio-off', '.q-radio__bg'], ['switch-off', '.q-toggle__track'], ['switch-mixed', '.q-toggle__track']]) {
      const selector = `#${id}-${role} ${part}`
      record(scheme, `${id} ${role} perimeter`, paintContrast((await read(page, selector, ['border-top-color']))['border-top-color'], canvas), 3)
    }
    for (const [id, pseudo, edge, style] of [
      ['switch-icon', '::before', 'border-inline-start', 'solid'],
      ['switch-off', '::after', 'border-top', 'solid'],
      ['switch-mixed', '::after', 'border-top', 'dashed'],
    ]) {
      const selector = `#${id}-${role}`
      const track = `${selector} .q-toggle__track`
      const thumb = await read(page, `${selector} .q-toggle__thumb`, ['background-color', 'border-top-color'], '::after')
      const icon = await read(page, `${selector} .q-toggle__thumb .q-icon`, ['color', 'opacity'])
      const glyph = await read(page, track, ['content', `${edge}-style`, `${edge}-color`], pseudo)
      const fill = await surface(page, track)
      const drawn = marks || id === 'switch-mixed'
      assert.equal(glyph.content, drawn ? '""' : 'none')
      if (drawn) assert.equal(glyph[`${edge}-style`], style)
      assert.equal(icon.opacity, '1')
      if (id === 'switch-icon' && !forced) assert.deepEqual(fill, roleFill)
      if (drawn) record(scheme, `${id} ${role} track mark`, paintContrast(glyph[`${edge}-color`], fill), 3)
      record(scheme, `${id} ${role} thumb icon`, paintContrast(icon.color, opaque(thumb['background-color'], selector)), 3)
      const thumbBoundary = Math.max(paintContrast(thumb['background-color'], fill), paintContrast(thumb['border-top-color'], fill))
      record(scheme, `${id} ${role} thumb vs track`, thumbBoundary, 3)
    }

    for (const [id, thumbs] of [['slider', 1], ['range', 2]]) {
      const selector = `#${id}-${role}`
      const unfilled = await surface(page, `${selector} .q-slider__inner`)
      const filled = await surface(page, `${selector} .q-slider__selection`)
      if (!forced) assert.deepEqual(filled, roleFill)
      record(scheme, `${id} ${role} fill vs well`, contrast(filled, unfilled), 3)
      const track = await read(page, `${selector} .q-slider__inner`, ['border-top-color'])
      record(scheme, `${id} ${role} well edge`, paintContrast(track['border-top-color'], canvas), 3)
      assert.equal(await page.locator(`${selector} .q-slider__thumb`).count(), thumbs)
      for (let index = 0; index < thumbs; index++) {
        const thumb = await read(page, `${selector} .q-slider__thumb:nth-child(${index + 1} of .q-slider__thumb)`, PAINT)
        record(scheme, `${id} ${role} thumb ${index + 1} vs well`, Math.max(
          paintContrast(thumb['background-color'], unfilled), paintContrast(thumb['border-top-color'], unfilled),
        ), 3)
        record(scheme, `${id} ${role} thumb ${index + 1} vs fill`, Math.max(
          paintContrast(thumb['background-color'], filled), paintContrast(thumb['border-top-color'], filled),
        ), 3)
      }
    }
  }
}

async function verifyChrome(page, scheme, forced, edges = false, reducedTransparency = false) {
  for (const [id, tray, filled] of [
    ...barRoles.flatMap((role) => barCompositions.map((composition) => {
      const id = `${composition}-${role}`
      return [composition === 'footer-colored-tabs' ? `tabs-${id}` : id, `tabs-${id}`, true]
    })),
    ['neutral-header', 'header-tabs'], ['neutral-direct-header', 'header-direct-tabs'], ['neutral-footer', 'footer-tabs'],
    ['neutral-footer-toolbar', 'footer-nested-tabs'], ['neutral-toolbar', 'toolbar-tabs'],
    ['neutral-bar', 'bar-tabs'], ['native-dark-bar', 'native-dark-tabs', true],
    ['inner-mixed-toolbar', 'mixed-tabs', true], ['inner-neutral-bar', 'neutral-reset-tabs'],
  ]) {
    const container = `#${id}`
    const tabs = `#${tray}`
    const chrome = await read(page, container, ['color', 'background-color', 'backdrop-filter', 'background-image'])
    assert.equal(chrome['backdrop-filter'], 'none', `${scheme} ${container}`)
    assert.equal(chrome['background-image'], 'none', `${scheme} ${container}`)
    if (id === 'neutral-footer' && !reducedTransparency) assert.equal(rgb(chrome['background-color'])[3], 0)
    else opaque(chrome['background-color'], `${scheme} ${container}`)
    const trayPaint = await read(page, tabs, ['background-color', 'backdrop-filter'])
    // The floating dock is the one frosted tray; every calmer mode paints it opaque.
    const frosted = id === 'neutral-footer' && !forced && !edges && !reducedTransparency && !scheme.startsWith('reading')
    if (frosted) assert.match(trayPaint['backdrop-filter'], /blur/)
    else assert.equal(trayPaint['backdrop-filter'], 'none')
    if (id === 'neutral-footer' && !frosted) opaque(trayPaint['background-color'], `${scheme} dock`)
    if (filled && id !== tray) assert.equal(rgb(trayPaint['background-color'])[3], 0)
    if (edges) {
      const edge = await read(page, tabs, ['border-top-color', 'border-top-width', 'border-top-style'])
      assert.ok(parseFloat(edge['border-top-width']) >= 1 && edge['border-top-style'] === 'solid')
      record(scheme, `${tabs} tray edge`, paintContrast(
        edge['border-top-color'], await surface(page, filled ? container : tabs),
      ), 3)
    }
    const active = `${tabs} [aria-selected="true"]`
    for (const selector of [active, `${tabs} [aria-selected="false"]:not(.disabled)`]) {
      const icon = `${selector} .q-icon svg`
      assert.equal(await page.locator(icon).count(), 1)
      const { fill } = await read(page, icon, ['fill'])
      record(scheme, `${selector} icon`, paintContrast(fill, await surface(page, selector)), 3)
    }
    const title = await page.locator(`${container} .q-toolbar__title`).count()
    if (title) {
      const selector = `${container} .q-toolbar__title`
      record(scheme, `${container} title`, paintContrast((await read(page, selector, ['color'])).color, await surface(page, selector)), 4.5)
    }
    const action = `#action-${id}`
    if (await page.locator(action).count()) {
      record(scheme, `${container} filled action`, paintContrast((await read(page, action, ['color'])).color, await surface(page, action)), 4.5)
    }
    const indicator = await read(page, `${active} .q-tab__indicator`, ['display', 'width', 'height', 'opacity', 'background-color'])
    if (id === 'neutral-footer' && !forced) {
      assert.equal(indicator.display, 'none')
      record(scheme, 'neutral footer selected pebble', contrast(await surface(page, active), await surface(page, tabs)), 3)
      await page.locator(active).focus()
      const focus = await read(page, active, ['outline-color', 'outline-width', 'outline-style', 'outline-offset'])
      assert.ok(parseFloat(focus['outline-width']) >= 1 && focus['outline-style'] === 'solid' && parseFloat(focus['outline-offset']) < 0)
      record(scheme, 'neutral footer selected pebble focus', paintContrast(focus['outline-color'], await surface(page, active)), 3)
    } else {
      assert.notEqual(indicator.display, 'none', `${scheme} ${id} selection mark`)
      assert.equal(indicator.opacity, '1')
      assert.ok(parseFloat(indicator.width) > 0 && parseFloat(indicator.height) >= 2)
      record(scheme, `${container} tab underline`, paintContrast(indicator['background-color'], await surface(page, active)), 3)
      if (!filled && !edges) {
        const key = await read(page, active, ['box-shadow', 'background-color'])
        opaque(key['background-color'], `${scheme} ${id} key`)
        if (!scheme.startsWith('reading')) assert.ok(raised(key['box-shadow']), `${scheme} ${id} active tab is a raised key`)
        assert.notDeepEqual(await surface(page, active), await surface(page, tabs), `${scheme} ${id} key has its own face`)
      }
    }
  }
}

// QColor keeps the shared segmented track and hidden indicator; zen's tab tray restyle stops at the picker.
async function verifyColorPickerTabs(page, scheme) {
  for (const part of ['.q-color-picker__header-tabs', '.q-color-picker__footer']) {
    const selector = `#frame-color-picker ${part} .q-tabs__content`
    const track = await page.locator(selector).evaluate((el) => {
      const probe = document.createElement('span')
      probe.style.background = 'var(--ods-segmented-track-bg)'
      el.append(probe)
      const expected = getComputedStyle(probe).backgroundColor
      probe.remove()
      const { paddingTop, backgroundColor } = getComputedStyle(el)
      return { expected, paddingTop, backgroundColor }
    })
    assert.equal(track.backgroundColor, track.expected, `${scheme} ${part} keeps the segmented track`)
    assert.ok(parseFloat(track.paddingTop) > 0, `${scheme} ${part} keeps the track padding`)
    const indicator = await read(page, `#frame-color-picker ${part} .q-tab--active .q-tab__indicator`, ['display'])
    assert.equal(indicator.display, 'none', `${scheme} ${part} indicator stays hidden`)
  }
}

async function verifyDestinations(page, scheme, forced, marks = false) {
  for (const [selector, pseudo, container] of [
    ['#list [data-current="true"]', '::before', '#list'],
    ['#drawer-list [data-current="true"]', '::before', '#drawer-list'],
    ['#mini-list [data-current="true"]', '::before', '#mini-list'],
    ['#mini-parent > .q-expansion-item__container > .q-item', '::before', '#mini-drawer'],
    ['#tree .q-tree__node--selected', '::after', '#tree'],
  ]) {
    const mark = await read(page, selector, ['content', 'width', 'height', 'display', 'background-color'], pseudo)
    if (!marks) {
      assert.equal(mark.content, 'none', `${scheme} ${selector} carries no rail at rest`)
      const current = await read(page, selector, ['font-weight', 'background-color', 'box-shadow'])
      const label = await page.locator(`${selector} .q-tree__node-header-content`).count()
      const weight = label ? (await read(page, `${selector} .q-tree__node-header-content`, ['font-weight']))['font-weight'] : current['font-weight']
      assert.ok(Number(weight) >= 600, `${scheme} ${selector} weight cue`)
      assert.ok(rgb(current['background-color'])[3] > 0, `${scheme} ${selector} wash or key`)
      if (selector.startsWith('#mini')) record(scheme, `${selector} current place vs ${container}`, contrast(await surface(page, selector), await surface(page, container)), 3)
      if (selector.startsWith('#drawer-list') && !scheme.startsWith('reading')) assert.ok(raised(current['box-shadow']), `${scheme} ${selector} is a raised key`)
      continue
    }
    assert.equal(mark.content, '""')
    assert.notEqual(mark.display, 'none', `${scheme} ${selector} mark`)
    assert.ok(parseFloat(mark.width) >= 2 && parseFloat(mark.height) > 0)
    for (const background of [selector, container]) {
      record(scheme, `${selector} current mark vs ${background}`, paintContrast(mark['background-color'], await surface(page, background)), 3)
    }
  }
  for (const design of designs) {
    const container = `#pagination-${design}`
    const selector = `${container} [aria-current="page"]`
    const face = await surface(page, selector)
    const text = await read(page, selector, ['color'])
    record(scheme, `${design} current page text`, paintContrast(text.color, face), 4.5)
    if (!marks && ['flat', 'outline'].includes(design)) {
      const [mark, current, other] = await Promise.all([read(page, selector, ['content'], '::after'), read(page, selector, ['box-shadow', 'border-top-color']), read(page, `${container} .q-btn[aria-label="1"]`, ['box-shadow', 'border-top-color'])])
      assert.equal(mark.content, 'none', `${scheme} ${design} current page carries no dash at rest`)
      if (design === 'outline') assert.notDeepEqual(rgb(current['border-top-color']), rgb(other['border-top-color']), `${scheme} outlined current page keeps its ring`)
      else if (!scheme.startsWith('reading')) assert.ok(raised(current['box-shadow']) && !raised(other['box-shadow']), `${scheme} flat current page is a raised key`)
    } else if (forced || ['flat', 'outline'].includes(design)) {
      const mark = await read(page, selector, ['content', 'border-bottom-color', 'border-bottom-width', 'border-bottom-style'], '::after')
      assert.equal(mark.content, '""')
      assert.equal(mark['border-bottom-style'], 'solid')
      assert.ok(parseFloat(mark['border-bottom-width']) >= 2)
      record(scheme, `${design} current page mark`, paintContrast(mark['border-bottom-color'], face), 3)
    } else {
      record(scheme, `${design} current page face`, contrast(face, await surface(page, container)), 3)
    }
  }
}

async function verifyRoleControls(page, scheme, edges = false, { scope = '[data-audit-surface]', minimum = 5000 } = {}) {
  await page.keyboard.press('Tab')
  const observations = await page.evaluate(async ({ edges, scope }) => {
    const layers = window.zenLayers
    const enabled = (node) => !node.matches('.disabled, [disabled], [aria-disabled="true"]')
    const entries = []
    for (const container of document.querySelectorAll(scope)) {
      const prefix = container.dataset.auditSurface
      for (const fixture of container.querySelectorAll('[data-audit], .q-pagination .q-btn')) {
        const node = fixture.dataset.audit?.startsWith('field-') ? fixture.closest('.q-field') : fixture
        if (!enabled(node)) continue
        const family = node.closest('[data-family]')?.dataset.family
        const name = `${prefix}/${fixture.dataset.audit ?? family + '/' + node.textContent.trim()}`
        const field = node.matches('.q-field')
        const kind = field ? 'field' : fixture.dataset.audit?.endsWith('copy') ? 'copy'
          : ['rating', 'knob', 'slider'].find((audit) => fixture.dataset.audit?.endsWith(audit)) ?? 'control'
        const target = field ? node.querySelector('input, textarea, .q-select__focus-target')
          : kind === 'rating' ? node.querySelector('.q-rating__icon-container[tabindex="0"]') : node
        const anchor = field ? node.querySelector('.q-field__control') : node
        const parts = field
          ? node.querySelectorAll('.q-field__native, .q-field__label, .q-field__append .q-icon, .q-field__prefix, .q-field__suffix, .q-field__messages > div')
          : kind === 'rating' ? node.querySelectorAll('.q-rating__icon')
            : kind === 'knob' ? node.querySelectorAll('.q-circular-progress__text')
              : kind === 'slider' ? []
                : [node.querySelector('.q-checkbox__label, .q-radio__label, .q-toggle__label') ?? node,
                  ...node.querySelectorAll('.q-item__label--caption, svg, .q-chip__icon--remove')].filter((part) => !part.closest('.q-checkbox__bg, .q-radio__bg'))
        const focusTarget = kind === 'slider' ? node.querySelector('.q-slider__thumb')
          : kind === 'rating' ? target : node.querySelector('.q-checkbox__inner, .q-radio__inner, .q-toggle__inner') ?? anchor
        const add = (label, paint, backdrop, minimum, present = true, opacity = 1, extra = {}) => entries.push({ name: `${name} ${label}`, paint, backdrop, minimum, present, opacity, ...extra })
        const inspect = (state) => {
          for (const part of parts) {
            const computed = getComputedStyle(part)
            const icon = part instanceof SVGElement || part.classList.contains('q-icon')
            let opacity = 1
            let hidden = false
            for (let el = part; el && el !== node.parentElement; el = el.parentElement) {
              const style = getComputedStyle(el)
              opacity *= Number(style.opacity)
              hidden ||= style.display === 'none' || style.visibility === 'hidden'
            }
            if (!hidden) add(`${state} ${part.className.baseVal ?? part.className} ink`, part instanceof SVGElement ? computed.fill : computed.color,
              // A label above the control is drawn on the surface around the field.
              layers(field && part.matches('.q-field__label') && part.getBoundingClientRect().bottom <= anchor.getBoundingClientRect().top + 1 ? node : part), icon ? 3 : 4.5, true, opacity)
          }
          const mark = node.querySelector('.q-tab__indicator')
          // A light key cannot sit on a role fill, so a tab there keeps its underline in every mode; soft banners take the key.
          if (mark && node.getAttribute('aria-selected') === 'true') {
            const paint = getComputedStyle(mark)
            const key = getComputedStyle(node)
            const soft = node.closest('.q-banner:is(.bg-positive, .bg-negative, .bg-warning, .bg-info)')
            if (soft && !edges) add('raised tab label', getComputedStyle(node.querySelector('.q-tab__label')).color, layers(node), 4.5, paint.display === 'none' && key.boxShadow !== 'none' && key.backgroundColor !== getComputedStyle(node.closest('.q-tabs')).backgroundColor && Number(getComputedStyle(node.querySelector('.q-tab__label')).fontWeight) >= 600)
            else add('selection underline', paint.backgroundColor, layers(node), 3, paint.display !== 'none' && Number(paint.opacity) === 1)
          }
          if (node.matches('.q-item--active')) {
            const rail = getComputedStyle(node, '::before')
            if (edges) add('current item rail', rail.backgroundColor, layers(node), 3, rail.content === '""' && parseFloat(rail.width) >= 2)
            else add('current item weight', getComputedStyle(node).color, layers(node), 4.5, rail.content === 'none' && Number(getComputedStyle(node).fontWeight) >= 600)
          }
          if (node.matches('.q-btn[aria-current="page"]:is(.q-btn--flat, .q-btn--outline), .q-btn-toggle .q-btn[aria-pressed="true"]')) {
            const dash = getComputedStyle(node, '::after')
            // Every segment here holds an icon alone, so it keeps its drawn mark at rest.
            if (edges || node.matches('.q-btn-toggle > *')) add('selected action dash', dash.borderBottomColor, layers(node), 3, dash.content === '""' && parseFloat(dash.borderBottomWidth) >= 2)
            else add('selected action weight', getComputedStyle(node).color, layers(node), 4.5, dash.content === 'none' && Number(getComputedStyle(node).fontWeight) >= 600)
          }
          if (kind === 'rating') {
            const star = node.querySelector('.q-rating__icon--active')
            const dash = getComputedStyle(star, '::after')
            add('current star mark', dash.borderBottomColor, layers(star), 3, dash.content === '""' && parseFloat(dash.borderBottomWidth) >= 2)
          }
          if (kind === 'knob') {
            add('value arc', getComputedStyle(node.querySelector('.q-circular-progress__circle:last-of-type')).stroke, layers(node), 3)
          }
        }
        if (kind === 'copy') {
          inspect('static')
          continue
        }
        target.blur()
        if (field) await new Promise(resolve => setTimeout(resolve, 0))
        inspect('unfocused')
        target.focus({ preventScroll: true })
        if (field || kind === 'slider') await Vue.nextTick()
        inspect('focused')
        const focus = getComputedStyle(focusTarget)
        const sides = window.zenRing(focusTarget)
        add('keyboard focus', focus.outlineColor, null, 3,
          target.matches(':focus-visible') && sides.length >= 2 && parseFloat(focus.outlineWidth) >= 1 && focus.outlineStyle === 'solid'
            && (kind !== 'slider' || focusTarget.matches('.q-slider--focus')), 1, { sides })
        const action = node.querySelector('.q-chip__icon--remove, .q-field__focusable-action[tabindex]')
        if (action) {
          action.focus({ preventScroll: true })
          const paint = getComputedStyle(action)
          add('secondary action keyboard focus', paint.outlineColor, layers(action), 3,
            action.matches(':focus-visible') && parseFloat(paint.outlineWidth) >= 1 && paint.outlineStyle === 'solid')
          action.blur()
        }
        target.blur()
        if (field) await new Promise(resolve => setTimeout(resolve, 0))
        if (field || kind === 'slider') await Vue.nextTick()
        if (edges && node.matches('.q-tab')) {
          const paint = getComputedStyle(node)
          add('increased contrast tab edge', paint.outlineColor, layers(node), 3,
            parseFloat(paint.outlineWidth) >= 1 && paint.outlineStyle === 'solid')
        } else if (edges && (kind === 'rating' || kind === 'knob')) {
          const paint = getComputedStyle(target)
          add('increased contrast boundary', paint.outlineColor, null, 3,
            parseFloat(paint.outlineWidth) >= 1 && paint.outlineStyle === 'solid', 1, { sides: window.zenRing(target) })
        } else if (edges && kind === 'slider') {
          const paint = getComputedStyle(node.querySelector('.q-slider__inner'))
          add('increased contrast well boundary', paint.borderTopColor, layers(node), 3, parseFloat(paint.borderTopWidth) >= 1)
        } else if (edges) {
          const mark = node.querySelector('.q-checkbox__bg, .q-radio__bg, .q-toggle__track') ?? anchor
          const paint = getComputedStyle(mark)
          const side = node.matches('.q-field--borderless') && !node.matches('.ods-field--ghost') ? 'bottom' : 'top'
          const face = node.matches('.q-btn-toggle .q-btn[aria-pressed="true"]') ? mark : mark.parentElement
          // A selected mark is bounded by its own role fill as much as by its edge.
          const filled = mark.matches(':is(.q-checkbox__inner--truthy, .q-checkbox__inner--indet) .q-checkbox__bg, .q-toggle__inner--truthy .q-toggle__track')
          add('increased contrast boundary', paint.getPropertyValue(`border-${side}-color`), layers(face), 3,
            parseFloat(paint.getPropertyValue(`border-${side}-width`)) >= 1, 1, filled ? { alternative: [paint.backgroundColor, layers(face)] } : {})
        }
      }
    }
    return entries
  }, { edges, scope })
  assert.ok(observations.length > minimum, `the ${scope} matrix rendered`)
  const composite = (stack) => stack.map(rgb).reduce((behind, face) => mix(face, behind, face[3]), [255, 255, 255])
  const measure = (paint, stack, opacity) => {
    const surface = composite(stack)
    const ink = rgb(paint)
    return contrast(mix(ink, surface, ink[3] * opacity), surface)
  }
  const failures = []
  for (const { name, paint, backdrop, sides, alternative, minimum, present, opacity } of observations) {
    const stacks = sides ?? [backdrop]
    let ratio = stacks.length ? Math.min(...stacks.map((stack) => measure(paint, stack, opacity))) : 0
    if (alternative) ratio = Math.max(ratio, measure(alternative[0], alternative[1], opacity))
    if (!present || ratio < minimum) failures.push({ name, present, paint, surfaces: stacks.map(composite), ratio, minimum })
    else record(scheme, name, ratio, minimum)
  }
  if (failures.length) {
    const unique = new Map(failures.map((failure) => [failure.name.replace(/^[^/]+\//, ''), failure]))
    for (const failure of unique.values()) console.error(JSON.stringify(failure))
  }
  assert.equal(failures.length, 0, `${scheme}: all ${scope} observations must meet their contrast and visibility thresholds`)
  console.log(`${scheme}: ${observations.length} ${scope} observations passed`)
}

async function verifyControlPerimeters(page, scheme) {
  for (const [selector, edge, behind] of [
    ...['outline-button', 'flat-button', 'tonal-button', 'standard-group', 'push-group', 'unelevated-group',
      'segments', 'chip', 'outline-chip', 'solid-chip', 'option-card', 'card', 'glass',
    ].map((id) => [`#${id}`]),
    ...roles.flatMap((role) => [
      [`#fill-${role}`], [`#bar-group-${role}`, undefined, `#bar-${role}`],
    ]),
    ...['date', 'time', 'color-picker', 'editor', 'splitter', 'uploader', 'stepper', 'table'].map((name) =>
      [`#frame-${name} > .q-${name === 'table' ? 'table__container' : name}`]),
    ...designs.map((design) => [`#pagination-${design} [aria-current="page"]`]),
    ['#pagination-flat .q-btn[aria-label="1"]'],
    ['#pagination-input .q-field__control'],
    ...['filled', 'standout', 'readonly', 'borderless'].map((design) =>
      [`[data-edge-field="${design}"] .q-field__control`, design === 'borderless' ? 'bottom' : undefined]),
    ['[data-edge-field="textarea"] .q-field__control'],
    ['#field-group .q-field:first-child .q-field__control', 'left'],
    ['#field-group .q-field:nth-child(2) .q-field__control', 'top'],
    ['#field-group .q-btn', 'right'],
    ['#palette-pale'], ['#palette-strong'],
    ['#list [data-current="true"]', undefined, '#list'],
    ['#list [data-current="false"]', undefined, '#list'],
    ['#drawer', 'right'],
    ['#mini-drawer', 'right'],
    ['#neutral-header', 'bottom'],
    ['#neutral-footer-toolbar', 'top'],
    ['#footer-tabs'],
    ['#header-toolbar-accent', 'bottom', '#header-toolbar-accent'],
    ['#footer-toolbar-warning', 'top', '#footer-toolbar-warning'],
    ['#tabs-footer-colored-tabs-info', undefined, '#tabs-footer-colored-tabs-info'],
    ['#tabs-header-direct-dark', undefined, '#header-direct-dark'],
    ['#action-toolbar-accent', undefined, '#toolbar-accent'],
  ]) {
    for (const side of edge ? [edge] : ['top', 'right', 'bottom', 'left']) {
      const prefix = `border-${side}`
      const paint = await read(page, selector, [`${prefix}-width`, `${prefix}-style`, `${prefix}-color`])
      const name = `${selector} ${side} perimeter`
      assert.ok(paint && parseFloat(paint[`${prefix}-width`]) >= 1 && paint[`${prefix}-style`] !== 'none', `${scheme} ${name}`)
      record(scheme, name, paintContrast(paint[`${prefix}-color`], await surface(page, behind ?? 'body')), 3)
    }
  }
}

async function ringContrast(locator, ink) {
  const sides = await locator.evaluate((element) => window.zenRing(element))
  assert.ok(sides.length >= 2, 'the ring must stay visible on at least two sides')
  return Math.min(...sides.map((stack) => paintContrast(ink, stack.map(rgb).reduce((behind, face) => mix(face, behind, face[3]), [255, 255, 255]).slice(0, 3))))
}

async function verifyKeyboardParts(page, scheme, edges = true) {
  await page.keyboard.press('Tab')
  const editor = '#frame-editor [contenteditable="true"]'
  for (const selector of ['#frame-date .q-date__header-link[tabindex="0"]', '#frame-time [role="spinbutton"][tabindex="0"]',
    '#frame-color-picker .q-color-picker__spectrum[tabindex="0"]', editor,
    '#tree [role="treeitem"][tabindex="0"]', '#rating-primary [role="radio"][tabindex="0"]', '#knob']) {
    // At rest contrast the editor shows focus on its frame, not on the editable area.
    if (!edges && selector === editor) continue
    const targets = page.locator(selector)
    assert.ok(await targets.count(), `${scheme} ${selector} rendered`)
    for (const target of await targets.all()) {
      const state = () => target.evaluate((el) => {
        const paint = getComputedStyle(el)
        return { width: paint.outlineWidth, style: paint.outlineStyle, ink: paint.outlineColor, offset: paint.outlineOffset, focused: el.matches(':focus-visible') }
      })
      await target.blur()
      if (edges) {
        const edge = await state()
        assert.ok(parseFloat(edge.width) >= 1 && edge.style === 'solid', `${scheme} ${selector} control boundary`)
        record(scheme, `${selector} control boundary`, await ringContrast(target, edge.ink), 3)
      }
      await target.focus()
      const focus = await state()
      assert.ok(focus.focused && parseFloat(focus.width) >= 1 && focus.style === 'solid', `${scheme} ${selector} keyboard focus`)
      record(scheme, `${selector} keyboard focus`, await ringContrast(target, focus.ink), 3)
      await target.blur()
    }
  }
}

async function verifyAuthorChrome(page, scheme, reducedTransparency = false) {
  for (const index of authorPaints.keys()) {
    for (const shell of authorShells) {
      const id = `#author-${shell}-${index}`
      const author = await read(page, id, ['color', 'background-color'])
      const clear = shell.endsWith('-clear')
      // Without a fill the author owns the ink over whatever sits behind; reduced transparency hands both to Zen.
      if (clear && reducedTransparency) opaque(author['background-color'], `${scheme} ${id}`)
      for (const selector of [`${id} .q-toolbar__title`, `${id}-action`]) {
        const { color } = await read(page, selector, ['color'])
        if (!clear || reducedTransparency) record(scheme, `${selector} author chrome text`, paintContrast(color, await surface(page, selector)), 4.5)
        assert.deepEqual(rgb(color), rgb(author.color), `${scheme} ${selector} keeps the chrome ink`)
        if (!clear) assert.deepEqual(await surface(page, selector), await surface(page, id), `${scheme} ${selector} keeps the author paint`)
      }
    }
  }
}

async function verifyNotify(page, scheme, edges = false) {
  await page.evaluate(() => window.zen.notify())
  await page.waitForSelector('[data-audit-surface^="notify-"]')
  await verifyRoleControls(page, `${scheme} notify`, edges, { scope: '[data-audit-surface^="notify-"]', minimum: 40 })
  await page.evaluate(() => window.zen.dismiss())
  await page.waitForSelector('[data-audit-surface^="notify-"]', { state: 'detached' })
}

function verifyMenuMark(paint, scheme) {
  assert.equal(paint.menuMark.content, '""')
  assert.notEqual(paint.menuMark.display, 'none')
  assert.ok(parseFloat(paint.menuMark['border-bottom-width']) >= 2 && paint.menuMark['border-bottom-style'] === 'solid')
  record(scheme, 'current menu check vs menuItem', paintContrast(paint.menuMark['border-bottom-color'], opaque(paint.menuItem['background-color'], 'menuItem')), 3)
  // Frost is measured over the worst backdrops it can float on.
  const pane = rgb(paint.menu['background-color'])
  for (const [name, behind] of Object.entries({ black: [0, 0, 0], white: [255, 255, 255], page: opaque(paint.page['background-color'], 'page') })) {
    const seen = mix(pane, behind, pane[3])
    record(scheme, `current menu check vs menu over ${name}`, paintContrast(paint.menuMark['border-bottom-color'], seen), 3)
    record(scheme, `menu text over ${name}`, paintContrast(paint.menu.color, seen), 4.5)
    record(scheme, `menu caption over ${name}`, paintContrast(paint.menuCaption.color, seen), 4.5)
  }
}

function verifyFrost(paint, scheme, frosted) {
  if (frosted) assert.match(paint.menuGlass['backdrop-filter'], /blur/, `${scheme} menu is frosted`)
  else {
    assert.equal(paint.menuGlass['backdrop-filter'], 'none', `${scheme} menu drops its frost`)
    opaque(paint.menu['background-color'], `${scheme} menu`)
  }
}

// Captions and role text over the worst backdrops each floating pane can meet, at rest and on a hovered row.
async function verifyPaneInks(page, scheme) {
  await page.evaluate(() => window.zen.set({ menu: true, menuDark: true }))
  await page.waitForSelector('#menu-dark', { state: 'visible' })
  for (const [name, selector] of [['menu', '.q-menu:not(.q-menu--dark)'], ['dark menu', '#menu-dark'], ['dark list', '#menu-dark-list'], ['dock', '#footer-tabs'], ['bar', '#sticky-shrink .q-toolbar']]) {
    const { pane, hover, inks } = await page.evaluate(([selector, roles]) => {
      const host = document.querySelector(selector)
      const pane = host.closest('.q-menu') ?? host
      const probe = host.appendChild(document.createElement('span'))
      const inks = ['q-item__label--caption', 'ods-text-muted', ...roles.map((role) => `text-${role}`)].map((ink) => {
        probe.className = ink
        if (ink === 'q-item__label--caption') probe.style.color = 'var(--ods-fg-muted)'
        else probe.removeAttribute('style')
        return [ink, getComputedStyle(probe).color]
      })
      probe.style.background = 'color-mix(in srgb, var(--ods-fg-default) 6%, transparent)'
      const hover = getComputedStyle(probe).backgroundColor
      probe.remove()
      return { pane: getComputedStyle(pane).backgroundColor, hover, inks }
    }, [selector, roles])
    const [face, tint] = [rgb(pane), rgb(hover)]
    for (const [backdrop, behind] of Object.entries({ black: [0, 0, 0], white: [255, 255, 255] })) {
      const seen = mix(face, behind, face[3])
      for (const [ink, color] of inks) {
        record(scheme, `${name} ${ink} over ${backdrop}`, paintContrast(color, seen), 4.5)
        record(scheme, `${name} ${ink} over ${backdrop}, hovered`, paintContrast(color, mix(tint, seen, tint[3])), 4.5)
      }
    }
  }
  const edge = await read(page, '#menu-dark-switch .q-toggle__track', ['background-color', 'border-top-color'])
  const face = await read(page, '#menu-dark', ['background-color', 'color'])
  for (const behind of [[0, 0, 0], [255, 255, 255]]) {
    const pane = rgb(face['background-color']), seen = mix(pane, behind, pane[3])
    record(scheme, `switch edge on the dark menu over ${behind[0]}`, paintContrast(edge['border-top-color'], mix(rgb(face.color), seen, 0.06)), 3)
  }
  const card = await read(page, '#menu-dark-card .q-toggle__track', ['border-top-color'])
  record(scheme, 'switch edge on a primary card in the dark menu', paintContrast(card['border-top-color'], opaque((await read(page, '#menu-dark-card', ['background-color']))['background-color'], 'menu card')), 3)
  const light = await page.evaluate(() => {
    const pane = document.querySelector('.q-menu:not(.q-menu--dark)'), copy = pane.appendChild(document.querySelector('#toggle-on').cloneNode(true))
    const paint = [getComputedStyle(pane).backgroundColor, getComputedStyle(pane).color, getComputedStyle(copy.querySelector('.q-toggle__track')).borderTopColor]
    copy.remove()
    return paint.slice()
  })
  for (const behind of [[0, 0, 0], [255, 255, 255]]) {
    const pane = rgb(light[0]), seen = mix(pane, behind, pane[3])
    record(scheme, `switch edge on the menu over ${behind[0]}`, paintContrast(light[2], mix(rgb(light[1]), seen, 0.06)), 3)
  }
  await page.evaluate(() => window.zen.set({ menu: false, menuDark: false }))
  await page.waitForSelector('.q-menu', { state: 'detached' })
  const stop = await read(page, '#accent-dock .q-tab--active', ['color'])
  record(scheme, 'dock stop with its own active colour', paintContrast(stop.color, await surface(page, '#accent-dock .q-tab--active')), 4.5)
}

// The page light is decoration: every ink stays readable at its brightest point, and flat modes return to the plain page.
async function verifyPageLight(page, scheme, plain) {
  const { image, plainPage, washed, inks } = await page.evaluate((roles) => {
    const probe = document.body.appendChild(document.createElement('span'))
    const resolve = (property, value) => { probe.style[property] = value; return getComputedStyle(probe)[property] }
    const light = {
      image: getComputedStyle(document.body, '::before').backgroundImage,
      plainPage: resolve('backgroundColor', 'var(--ods-surface-1)'),
      washed: resolve('backgroundColor', 'color-mix(in srgb, var(--ods-surface-0) 45%, var(--ods-surface-1))'),
      inks: ['default', 'strong', 'muted', ...roles].map((ink) => [ink, resolve('color', `var(--ods-fg-${ink})`)]),
    }
    probe.remove()
    return light
  }, roles)
  if (plain) return assert.equal(image, 'none', `${scheme} page is plain`)
  const slider = await page.locator('#slider .q-slider__selection').evaluate((el) => getComputedStyle(el).backgroundImage)
  const halo = rgb(image.match(/radial-gradient\([^r]*(rgba?\([^)]*\))/)[1])
  // The light is centred 4rem above the window, on a 29rem radius.
  const lit = mix(halo, opaque(washed, 'light corner'), halo[3] * (1 - 4 / 29))
  for (const [index, stop] of slider.match(/\w+\([^()]*\)/g).map(rgb).entries()) record(scheme, `slider stop ${index} on the light corner`, contrast(stop, lit), 3)
  for (const [name, base] of [['page', plainPage], ['light corner', washed]])
    for (const [ink, color] of inks) record(scheme, `${ink} text on the ${name}`, paintContrast(color, mix(halo, opaque(base, name), halo[3])), 4.5)
}

// Coral marks carry no text; the slider fill warms from its origin, and every stop stays readable on its groove, the page and a card.
async function verifyCoral(page, scheme, flat) {
  const resolve = (value, scope = 'body') => page.evaluate(([value, scope]) => {
    const probe = document.querySelector(scope).appendChild(document.createElement('i'))
    probe.style.color = value
    const { color } = getComputedStyle(probe)
    probe.remove()
    return color
  }, [value, scope])
  const accent = rgb(await resolve('var(--ods-color-accent)'))
  const coral = flat || scheme.includes('dark') ? accent : [207, 93, 58, 1]
  const page_ = await surface(page, 'body')
  const card = opaque(await resolve('var(--ods-bg-card)'), `${scheme} card`)
  const track = opaque((await read(page, '#toggle-on .q-toggle__track', ['background-color']))['background-color'], `${scheme} coral switch`)
  const warm = (base) => scheme.includes('dark') ? { coral: base, honey: [base[0] - 21, base[1] + 16, base[2] - 30, 1] } : { coral: [base[0] + 22, base[1] + 19, base[2] + 17, 1], honey: [base[0] - 6, base[1] + 38, base[2] - 9, 1] }
  const near = (actual, expected, label) => actual.forEach((channel, index) => assert.ok(Math.abs(channel - expected[index]) < 1, `${scheme} ${label}: ${actual} vs ${expected}`))
  near(track, coral, 'switch coral')
  // An app's accent set on any container reaches every mark and gradient stop inside it.
  const nested = [29, 78, 216, 1]
  near(rgb((await read(page, '#toggle-override .q-toggle__track', ['background-color']))['background-color']), flat ? nested : warm(nested).coral, 'nested switch')
  for (const [name, behind] of [['page', page_], ['card', card]]) record(scheme, `coral switch vs ${name}`, contrast(track, behind), 3)
  for (const [id, direction] of [['slider', 'to right'], ['slider-reverse', 'to left'], ['slider-vertical', ''], ['slider-vertical-reverse', 'to top'], ['range', 'to right'], ['slider-override', 'to right']]) {
    const base = id === 'slider-override' ? nested : accent
    const expected = flat ? { coral: base } : warm(base)
    const fill = await read(page, `#${id} .q-slider__selection`, ['background-color', 'background-image'])
    near(rgb(fill['background-color']), expected.coral, `${id} coral`)
    if (flat) { assert.equal(fill['background-image'], 'none', `${scheme} ${id} fill is flat`); continue }
    const [, to, stops] = fill['background-image'].match(/^linear-gradient\((?:(to \w+), )?(.*)\)$/)
    assert.equal(to ?? '', direction, `${scheme} ${id} fill direction`)
    const [honey, end] = stops.match(/\w+\([^)]*\)/g).map(rgb)
    near(end, expected.coral, `${id} fill end`)
    near(honey, expected.honey, `${id} fill start`)
    if (base === nested) continue
    const groove = await surface(page, `#${id} .q-slider__inner`)
    for (const step of [0, 0.25, 0.5, 0.75, 1]) {
      const tone = mix(end, honey, step)
      for (const [name, behind] of [['groove', groove], ['page', page_], ['card', card]]) record(scheme, `${id} fill at ${step} vs ${name}`, contrast(tone, behind), 3)
    }
  }
}

// Coral marks on every wash the library paints; a hovered row is a wash too.
async function verifyCoralWashes(page, scheme) {
  for (const item of await page.locator('[data-marks]').all()) {
    const name = await item.getAttribute('data-marks')
    if (name === 'page') await item.hover()
    const behind = await locatorSurface(item)
    record(scheme, `coral switch on the ${name} wash`, contrast(rgb(await item.locator('.q-toggle__track').evaluate((el) => getComputedStyle(el).backgroundColor)), behind), 3)
    const gradient = await item.locator('.q-slider__selection').evaluate((el) => getComputedStyle(el).backgroundImage)
    for (const [index, stop] of gradient.match(/\w+\([^()]*\)/g).map(rgb).entries()) record(scheme, `coral slider stop ${index} on the ${name} wash`, contrast(stop, behind), 3)
  }
  await page.mouse.move(0, 0)
  for (const id of ['accent', 'auto']) record(scheme, `floating badge, ${id} text`, paintContrast((await read(page, `#badge-${id}`, ['color'])).color, await surface(page, `#badge-${id}`)), 4.5)
}

const textStart = (page, selector) => page.locator(selector).first().evaluate((element) => {
  const range = document.createRange()
  range.selectNodeContents(element)
  return range.getBoundingClientRect().left
})

async function verifyTables(page, scheme) {
  for (const role of barRoles) {
    for (const cell of ['thead th', 'tbody td']) {
      const selector = `#table-card-${role} ${cell}`
      const locator = page.locator(selector).first()
      record(scheme, `${role} card ${cell}`, paintContrast(await locator.evaluate((el) => getComputedStyle(el).color), await locatorSurface(locator)), 4.5)
    }
  }
  for (const cell of ['thead th', 'tbody td']) {
    const locator = page.locator(`#dark-table ${cell}`).first()
    record(scheme, `dark table on a card ${cell}`, paintContrast(await locator.evaluate((el) => getComputedStyle(el).color), await locatorSurface(locator)), 4.5)
  }
  record(scheme, 'label on an accent header in a primary card', paintContrast((await read(page, '#soft-header .q-toggle__label', ['color'])).color, await surface(page, '#soft-header')), 4.5)
  record(scheme, 'progress on an accent header in a primary card', paintContrast((await read(page, '#soft-header .q-linear-progress', ['color'])).color, await surface(page, '#soft-header')), 3)
  record(scheme, 'accent header on a primary fill', paintContrast((await read(page, '#role-header', ['color'])).color, await surface(page, '#role-header')), 4.5)
  assert.notEqual((await read(page, '#slot-tabs .q-tab--active .q-tab__indicator', ['display'])).display, 'none', `${scheme} a tab without a label draws its mark`)
  const row = page.locator('#data-table tbody tr.selected')
  const wash = () => locatorSurface(row.locator('td').nth(1))
  const rest = await wash()
  await row.hover()
  const hovered = await wash()
  const inks = await row.locator('td').nth(1).evaluate((cell) => ['muted', 'accent', 'positive', 'info'].map((ink) => {
    const probe = cell.appendChild(document.createElement('i'))
    probe.style.color = `var(--ods-fg-${ink})`
    const { color } = getComputedStyle(probe)
    probe.remove()
    return [ink, color]
  }))
  for (const [ink, color] of inks) record(scheme, `${ink} text on a hovered selected row`, paintContrast(color, hovered), 4.5)
  assert.deepEqual(hovered, rest, `${scheme} a selected row keeps its wash on hover`)
  await page.mouse.move(0, 0)
  for (const id of ['plain-table', 'dense-table']) assert.equal(await textStart(page, `#${id} .q-table__title`), await textStart(page, `#${id} thead th`), `${scheme} ${id} title lines up with its first column`)
  const radii = (selector) => page.locator(selector).evaluateAll((cells) => cells.map((cell) => getComputedStyle(cell).borderEndStartRadius))
  assert.ok((await radii('#cell-table td')).every((radius) => radius === '0px'), `${scheme} grid lines meet in square corners`)
  assert.notEqual((await radii('#data-table tbody tr.selected > td'))[0], '0px', `${scheme} a selected row is rounded at its end`)
}

async function verifySeparators(page, scheme) {
  const lines = (selector) => page.locator(selector).evaluateAll((items) => items.map((item) => {
    const { borderTopLeftRadius, borderTopColor, borderTopWidth } = getComputedStyle(item)
    return { radius: borderTopLeftRadius, line: borderTopWidth !== '0px' && !/rgba\(0, 0, 0, 0\)/.test(borderTopColor) }
  }))
  const rows = await lines('#separator-list > .q-item')
  assert.deepEqual(rows.map(({ radius }) => radius !== '0px'), [false, true, false, false], `${scheme} only the current row is a pebble`)
  assert.deepEqual(rows.map(({ line }) => line), [false, false, false, true], `${scheme} separators step back around the pebble`)
  for (const { radius } of await lines('#virtual-list .q-item')) assert.equal(radius, '0px', `${scheme} virtual rows keep straight separators`)
  const panels = await lines('#expansion-list > .q-expansion-item')
  assert.deepEqual(panels.map(({ radius }) => radius !== '0px'), [false, false, true, true], `${scheme} expansion rows are straight, expansion cards rounded`)
  assert.deepEqual(panels.map(({ line }) => line), [false, true, false, false], `${scheme} cards draw no separator`)
}

async function verifyProgress(page, scheme) {
  for (const role of ['none', ...barRoles]) {
    const bar = `[data-progress="${role}"] .q-linear-progress`
    const [model, track, behind] = [await surface(page, `${bar}__model`), await surface(page, `${bar}__track`), await surface(page, `[data-progress="${role}"]`)]
    record(scheme, `progress value on ${role}`, contrast(model, behind), 3)
    record(scheme, `progress value vs its track on ${role}`, contrast(model, track), 3)
  }
}

// Native parts whose own radius, clip or inset once disagreed with their frame.
async function verifyJoints(page, scheme) {
  const radius = async (selector) => (await read(page, selector, ['border-top-left-radius']))['border-top-left-radius']
  assert.equal(await radius('#ink-tabs .q-tab--active'), await radius('#tabs .q-tab--active'), `${scheme} ink tabs share the tray's inner radius`)
  opaque((await read(page, '#frame-color-picker .q-color-picker__header-banner', ['background-color']))['background-color'], `${scheme} strip behind the colour field`)
  await page.evaluate(() => window.zenUploader.addFiles([new File(['a'], 'a.txt')]))
  await page.waitForSelector('#uploader-files .q-uploader__file')
  assert.equal((await read(page, '#uploader-files .q-uploader__file', ['overflow'])).overflow, 'hidden', `${scheme} file status stays inside its frame`)
  const bar = await read(page, '#neutral-bar', ['padding-left', 'border-top-left-radius'])
  assert.ok(parseFloat(bar['padding-left']) >= 12, `${scheme} bar text clears its rounded corner`)
  await page.hover('#icon-tabs .q-tab--active')
  assert.match((await read(page, '#icon-tabs .q-tab--active', ['background-image']))['background-image'], /gradient/, `${scheme} hover keeps the selected key face`)
  await page.mouse.move(0, 0)
}

async function verifyForcedMarks(page, scheme) {
  for (const surface_ of ['panel-primary', 'panel-accent', 'banner-info']) {
    for (const checked of [true, false]) {
      const ring = `[data-audit-surface="${surface_}"] [data-audit="QRadio-${checked}"] .q-radio__bg`
      const paint = await read(page, ring, ['border-top-color', 'background-color'])
      record(scheme, `${ring} forced ring`, contrast(rgb(paint['border-top-color']), opaque(paint['background-color'], ring)), 3)
      record(scheme, `${ring} forced ring vs surface`, contrast(rgb(paint['border-top-color']), await surface(page, `[data-audit-surface="${surface_}"]`)), 3)
    }
  }
  for (const role of ['none', 'primary']) {
    const bar = `[data-progress="${role}"] .q-linear-progress`
    const behind = await surface(page, `[data-progress="${role}"]`)
    const frame = await read(page, bar, ['border-top-width', 'border-top-color'])
    assert.ok(parseFloat(frame['border-top-width']) >= 1, `${scheme} ${bar} frame`)
    record(scheme, `${bar} forced frame`, contrast(rgb(frame['border-top-color']), behind), 3)
    record(scheme, `${bar} forced value`, contrast(await surface(page, `${bar}__model`), behind), 3)
  }
}

// Reading keeps no decorative shadow on any element, and never moves a part away from its value.
async function verifyFlat(page, scheme) {
  const shadows = await page.evaluate(() => [...document.querySelectorAll('body, body *')].flatMap((element) => [null, '::before', '::after'].flatMap((pseudo) => {
    const { boxShadow, content, display } = getComputedStyle(element, pseudo)
    if (boxShadow === 'none' || display === 'none' || (pseudo && content === 'none') || element.closest('.q-color-picker__spectrum-circle')) return []
    return [[`${element.className.baseVal ?? element.className}${pseudo ?? ''}`, boxShadow]]
  })))
  assert.deepEqual([...new Set(shadows.filter(([, shadow]) => layers(shadow).length).map(([name]) => name))], [], `${scheme} drops every decorative shadow`)
  const gap = await page.evaluate(() => {
    const [track, thumb] = ['.q-slider__track', '.q-slider__thumb'].map((part) => document.querySelector(`#slider ${part}`).getBoundingClientRect())
    return Math.abs(thumb.left + thumb.width / 2 - (track.left + track.width * 0.4))
  })
  assert.ok(gap < 1, `${scheme} slider thumb sits on its value, off by ${gap}px`)
}

// Cases where a rule for one shape once leaked onto, or missed, its neighbour.
async function verifyNeighbours(page, scheme, mode) {
  const canvas = await surface(page, 'body')
  for (const selector of ['#painted-self .q-item--active .q-icon', '#painted-self .q-item--active .q-expansion-item__toggle-icon']) {
    record(scheme, `${selector} on its key`, paintContrast((await read(page, selector, ['color'])).color, await surface(page, '#painted-self .q-item--active')), 3)
  }
  for (const [id, frosted] of [['shrink', mode === 'rest'], ['expand', false], ['card', false]]) {
    const bar = await read(page, `#sticky-${id} .q-toolbar`, ['backdrop-filter', 'box-shadow'])
    assert.equal(/blur/.test(bar['backdrop-filter']), frosted, `${scheme} sticky ${id} toolbar frost`)
    if (id !== 'shrink' || mode === 'reading') assert.ok(!raised(bar['box-shadow']), `${scheme} sticky ${id} toolbar keeps no floating shadow`)
  }
  const [bar, sticky] = await page.evaluate(() => ['#sticky-expand .q-toolbar', '#sticky-expand'].map((selector) => document.querySelector(selector).getBoundingClientRect().width))
  assert.equal(bar, sticky, `${scheme} an expanded sticky toolbar stays full width`)
  // A keyboard step, so programmatic focus shows its ring after pointer checks.
  await page.keyboard.press('Tab')
  for (const [button, face] of [['#filled-group .q-btn:first-child', true], ['#standard-group .q-btn', false]]) {
    await page.focus(button)
    const ring = await read(page, button, ['outline-color', 'outline-width', 'outline-style', 'outline-offset'])
    assert.ok(parseFloat(ring['outline-width']) >= 2 && ring['outline-style'] === 'solid' && parseFloat(ring['outline-offset']) < 0, `${scheme} ${button} rings inside its face`)
    record(scheme, `${button} focus ring`, paintContrast(ring['outline-color'], await surface(page, face ? button : '#standard-group')), 3)
  }
  assert.ok(!raised((await read(page, '#filled-unelevated-group', ['box-shadow']))['box-shadow']), `${scheme} an unelevated filled group stays flat`)
  if (mode === 'rest') assert.ok(raised((await read(page, '#filled-group', ['box-shadow']))['box-shadow']), `${scheme} a filled group is raised`)
  const segment = await read(page, '#segments [aria-pressed="true"]', ['content', 'border-bottom-width'], '::after')
  assert.equal(segment.content, mode === 'enhanced' ? '""' : 'none', `${scheme} text segment mark`)
  const satin = await read(page, '#fill-primary', ['background-image'], '::before')
  if (mode === 'reading') {
    assert.equal(satin['background-image'], 'none', `${scheme} drops the satin`)
    // The dark card's literal paint, so a card that stayed light cannot agree with itself.
    assert.deepEqual(await surface(page, '#local-dark'), [43, 40, 36], `${scheme} a local-dark card is dark`)
    for (const selector of ['#local-dark', '#local-dark .q-btn']) {
      assert.equal((await read(page, selector, ['border-top-color']))['border-top-color'], 'rgb(70, 64, 55)', `${scheme} ${selector} takes the dark edge`)
    }
  }
  if (mode === 'rest') {
    for (const selector of ['#tree .q-tree__node--selected']) record(scheme, `${selector} wash on the page`, contrast(await surface(page, selector), canvas), 1.12)
    if (scheme === 'dark') assert.ok(contrast(await surface(page, '#neutral-bar'), canvas) < 3, 'dark bars stay dark')
  }
}

// Computed colours cannot see the satin veil, so an app's own primary is sampled from pixels.
async function verifyCustomPrimary(page, scheme) {
  for (const [fill, ink] of [['#1976d2', '#ffffff'], ['#2e7d32', '#ffffff'], ['#ffc107', '#000000'], ['#808080', '#000000']]) {
    await page.evaluate(([fill, ink]) => {
      for (const [name, value] of [['--ods-color-primary', fill], ['--q-primary', fill], ['--ods-text-on-primary', ink]]) document.body.style.setProperty(name, value)
    }, [fill, ink])
    const shot = (await page.locator('#fill-primary').screenshot()).toString('base64')
    const rows = await page.evaluate(async (data) => {
      const image = new Image()
      image.src = `data:image/png;base64,${data}`
      await image.decode()
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
      const context = canvas.getContext('2d')
      context.drawImage(image, 0, 0)
      return [0.3, 0.4, 0.5, 0.6, 0.7].map((row) => [...context.getImageData(9, Math.round(image.height * row), 1, 1).data].slice(0, 3))
    }, shot)
    const text = ink === '#ffffff' ? [255, 255, 255] : [0, 0, 0]
    for (const row of rows) record(scheme, `${fill} primary under its label`, contrast(row, text), 4.5)
  }
  await page.evaluate(() => document.body.removeAttribute('style'))
}

async function verifyGroupPerimeters(page, scheme, enhanced) {
  const canvas = opaque((await read(page, 'body', ['background-color']))['background-color'], scheme)
  for (const style of ['flat', 'outline']) {
    for (const edge of ['top', 'right', 'bottom', 'left']) {
      const prefix = `border-${edge}`
      const group = await read(page, `#group-${style}`, [`${prefix}-width`, `${prefix}-style`, `${prefix}-color`])
      const label = `${style} group ${edge} perimeter`
      if (enhanced) {
        assert.ok(parseFloat(group[`${prefix}-width`]) >= 1)
        assert.equal(group[`${prefix}-style`], 'solid')
        record(scheme, label, contrast(opaque(group[`${prefix}-color`], label), canvas), 3)
      } else {
        assert.equal(rgb(group[`${prefix}-color`])[3], 0, `${scheme} ${label} stays soft`)
      }
    }
  }
}

const only = (scheme) => !process.env.ODS_ZEN_SCHEME || process.env.ODS_ZEN_SCHEME === scheme
const browser = await chromium.launch()
try {
  for (const scheme of ['light', 'dark'].filter(only)) {
    const bodyClass = `ods-ui ods-variant-zen ods-theme-${scheme}`
    const page = await mount(browser, bodyClass)
    try {
      const paint = await observe(page)
      await verifyIconSegments(page, scheme)
      await verifyNeighbours(page, scheme, 'rest')
      await verifyCustomPrimary(page, scheme)
      await verifyRoleSwitches(page, scheme)
      await verifyRoleControls(page, scheme)
      await verifyNotify(page, scheme)
      await verifyKeyboardParts(page, scheme, false)
      await verifyAuthorChrome(page, scheme)
      await verifyBarTabs(page, scheme)
      await verifyRoleSelection(page, scheme, false)
      await verifyChrome(page, scheme, false)
      await verifyDestinations(page, scheme, false)
      await verifyColorPickerTabs(page, scheme)
      await verifyGroupPerimeters(page, scheme, false)
      verifyFrost(paint, scheme, true)
      await verifyPaneInks(page, scheme)
      await verifyPageLight(page, scheme, false)
      await verifyCoral(page, scheme, false)
      await verifyCoralWashes(page, scheme)
      await verifyTables(page, scheme)
      await verifySeparators(page, scheme)
      await verifyProgress(page, scheme)
      await verifyJoints(page, scheme)

      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] })
      assert.ok(await page.evaluate(() => matchMedia('(prefers-reduced-transparency: reduce)').matches))
      for (const selector of ['#glass', '#button', '.q-field__control', '#tabs', '#icon-segments']) {
        const material = await read(page, selector, ['background-color', 'backdrop-filter'])
        opaque(material['background-color'], `${scheme} reduced transparency ${selector}`)
        assert.equal(material['backdrop-filter'], 'none')
      }
      verifyFrost(await observe(page), `${scheme} reduced transparency`, false)
      await verifyChrome(page, `${scheme} reduced transparency`, false, false, true)
      await verifyAuthorChrome(page, `${scheme} reduced transparency`, true)
      for (const id of ['transparent-toolbar', 'transparent-header', 'transparent-header-toolbar', 'transparent-dark-bar',
        ...barRoles.flatMap((role) => [`nested-header-transparent-toolbar-${role}`, `nested-footer-transparent-toolbar-${role}`])]) {
        const selector = `#${id}`
        opaque((await read(page, selector, ['background-color']))['background-color'], `${scheme} ${selector}`)
        record(scheme, `${selector} reduced-transparency text`, paintContrast((await read(page, selector, ['color'])).color, await surface(page, selector)), 4.5)
      }
      await verifyGroupPerimeters(page, `${scheme} reduced transparency`, false)
      await cdp.send('Emulation.setEmulatedMedia', { features: [] })
      await cdp.detach()

      // Text legibility on the real painted control fills.
      for (const [label, sample, backdrop] of [
        ['button label', paint.button, paint.button],
        ['field text', paint.field, paint.field],
        ['active tab label', paint.tabActive, paint.tabActive],
        ['idle tab label', paint.tabIdle, paint.tabsTrack],
        ['active segment label', paint.segmentActive, paint.segmentActive],
        ['menu item', paint.menuItem, paint.menuItem],
      ]) {
        const fill = opaque(backdrop['background-color'], `${scheme} ${label}`)
        record(scheme, label, paintContrast(sample.color, fill), 4.5)
      }

      // Every role fill, in every interactive state the profile can reach, is
      // measured against the on-fill text actually painted on it. Pressed is
      // held with a real pointer because Chromium cannot be asked for :active.
      for (const [role, selector, filledRole] of roles.flatMap((role, index) => [
        [role, `#fill-${role}`], [`${actionRole(index)} button in ${role} bar`, `#bar-fill-${role}`, actionRole(index)],
      ])) {
        const rest = await read(page, selector, PAINT)
        record(scheme, `${role} fill rest`, paintContrast(rest.color, opaque(rest['background-color'], `${scheme} ${role} rest`)), 4.5)
        if (filledRole) {
          const normal = await read(page, `#fill-${filledRole}`, ['color', 'background-color'])
          assert.deepEqual(rgb(rest.color), rgb(normal.color), `${scheme} ${role} keeps its on-fill foreground`)
          assert.deepEqual(rgb(rest['background-color']), rgb(normal['background-color']), `${scheme} ${role} keeps its own fill`)
        } else {
          record(scheme, `${role} fill vs page`, contrast(opaque(rest['background-color'], `${scheme} ${role}`), opaque(paint.page['background-color'], `${scheme} page`)), 3)
        }

        await page.hover(selector)
        const hover = await read(page, selector, PAINT)
        record(scheme, `${role} fill hover`, paintContrast(hover.color, opaque(hover['background-color'], `${scheme} ${role} hover`)), 4.5)

        const box = await page.locator(selector).boundingBox()
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
        await page.mouse.down()
        const pressed = await read(page, selector, PAINT)
        await page.mouse.up()
        assert.notEqual(pressed['background-color'], rest['background-color'], `${scheme} ${role} must repaint when pressed`)
        record(scheme, `${role} fill pressed`, paintContrast(pressed.color, opaque(pressed['background-color'], `${scheme} ${role} pressed`)), 4.5)
        assert.match(pressed['box-shadow'], /inset/, `${scheme} ${role} pressed recedes into an inset`)
      }
      // Pressed recedes for the neutral face too: an inset, never more lift.
      const neutral = await page.locator('#button').boundingBox()
      await page.mouse.move(neutral.x + neutral.width / 2, neutral.y + neutral.height / 2)
      await page.mouse.down()
      const neutralPressed = await read(page, '#button', ['box-shadow', 'transform'])
      await page.mouse.up()
      assert.match(neutralPressed['box-shadow'], /inset/, `${scheme} neutral pressed recedes into an inset`)
      const lift = neutralPressed.transform === 'none' ? 0 : Number(neutralPressed.transform.match(/matrix\(([^)]+)\)/)[1].split(',')[5])
      assert.ok(lift >= 0, `${scheme} neutral pressed never lifts (translateY ${lift})`)
      await page.mouse.move(0, 0)

      record(scheme, 'selected menu item', paintContrast(paint.menuItem.color, opaque(paint.menuItem['background-color'], `${scheme} selected item`)), 4.5)
      verifyMenuMark(paint, scheme)

      // Disabled text is exempt from WCAG 1.4.3, so it is measured and reported
      // at the 3:1 non-text floor rather than silently skipped.
      record(scheme, 'disabled button label', paintContrast(paint.disabled.color, opaque(paint.page['background-color'], `${scheme} disabled`)), 3)

      const boundaries = [
        ['button', 'page'], ['field', 'page'], ['tabsTrack', 'page'], ['menu', 'page'], ['menuItem', 'menu'],
      ]
      for (const [part, behind] of boundaries) {
        const ratio = paintContrast(paint[part]['border-top-color'], rgb(paint[behind]['background-color']).slice(0, 3))
        assert.ok(ratio < 3, `${scheme} ${part} rest edge should be soft, got ${ratio.toFixed(3)}:1`)
      }
      for (const media of [{ contrast: 'more' }, { contrast: 'no-preference', forcedColors: 'active' }]) {
        await page.emulateMedia({ colorScheme: scheme, ...media })
        await verifyGroupPerimeters(page, `${scheme} ${media.forcedColors ?? media.contrast}`, true)
        const medium = `${scheme} ${media.forcedColors ?? media.contrast}`
        await verifyIconSegments(page, medium, '#icon-segments', true)
        await verifyNeighbours(page, medium, 'enhanced')
        if (media.contrast === 'more') await verifyRoleSwitches(page, medium, true)
        await verifyControlPerimeters(page, medium)
        if (media.contrast === 'more') {
          await verifyRoleControls(page, medium, true)
          await verifyNotify(page, medium, true)
          await verifyKeyboardParts(page, medium)
        }
        await verifyAuthorChrome(page, medium)
        await verifyRoleSelection(page, medium, media.forcedColors === 'active', true)
        await verifyChrome(page, medium, media.forcedColors === 'active', true)
        await verifyDestinations(page, medium, media.forcedColors === 'active', true)
        const enhanced = await observe(page)
        verifyMenuMark(enhanced, medium)
        verifyFrost(enhanced, medium, false)
        await verifyPageLight(page, medium, true)
        if (media.contrast === 'more') { await verifyPaneInks(page, medium); await verifyCoral(page, medium, true); await verifyProgress(page, medium) } else await verifyForcedMarks(page, medium)
        const over = (paint) => { const ink = rgb(paint); return mix(ink, opaque(enhanced.page['background-color'], medium), ink[3]) }
        for (const [glyph, track] of [['glyphOn', 'toggleOn'], ['glyphOff', 'toggleOff']]) record(scheme, `${medium} ${glyph}`, paintContrast(enhanced[glyph], over(enhanced[track]['background-color'])), 3)
        record(scheme, `${medium} active tab underline`, paintContrast(enhanced.indicator['background-color'], opaque(enhanced.tabActive['background-color'], medium)), 3)
        assert.ok(parseFloat(enhanced.indicator.height) >= 2 && parseFloat(enhanced.indicator.width) < enhanced.activeTabWidth / 2, `${medium} underline is a short dash`)
        for (const [part, behind] of boundaries) {
          assert.ok(parseFloat(enhanced[part]['border-top-width']) >= 1, `${scheme} ${part} needs a boundary`)
          const ratio = paintContrast(enhanced[part]['border-top-color'], opaque(enhanced[behind]['background-color'], scheme))
          record(scheme, `${part} boundary in ${media.forcedColors ?? media.contrast}`, ratio, 3)
        }
      }
      await page.emulateMedia({ contrast: 'no-preference', forcedColors: 'none' })

      for (const [label, sample, behind] of [
        ['switch off track boundary', paint.toggleOff, paint.page],
        ['checkbox well boundary', paint.checkOff, paint.page],
      ]) {
        assert.ok(parseFloat(sample['border-top-width']) >= 1, `${scheme} ${label}: no boundary, width ${sample['border-top-width']}`)
        assert.notEqual(sample['border-top-style'], 'none', `${scheme} ${label} boundary style`)
        record(scheme, label, paintContrast(sample['border-top-color'], opaque(behind['background-color'], `${scheme} ${label}`)), 3)
      }

      // State indicators that are not text clear the 3:1 non-text minimum on what they sit on.
      record(scheme, 'switch on track vs page', contrast(opaque(paint.toggleOn['background-color'], `${scheme} switch on`), opaque(paint.page['background-color'], `${scheme} page`)), 3)
      record(scheme, 'checkbox checked vs page', contrast(opaque(paint.checkOn['background-color'], `${scheme} checked`), opaque(paint.page['background-color'], `${scheme} page`)), 3)
      record(scheme, 'slider value bubble', paintContrast(paint.bubbleText.color, opaque(paint.bubble['background-color'], `${scheme} bubble`)), 4.5)

      // Tactile depth: raised faces lift, wells recess, and the active tab is a raised key plus weight.
      assert.notEqual(paint.button['box-shadow'], 'none', `${scheme} button keeps gentle raised depth`)
      assert.match(paint.field['box-shadow'], /inset/, `${scheme} field keeps a recessed well`)
      assert.match(paint.toggleOff['box-shadow'], /inset/, `${scheme} switch track is a recessed well`)
      assert.match(paint.checkOff['box-shadow'], /inset/, `${scheme} checkbox is a recessed well`)
      assert.match(paint.tabsTrack['box-shadow'], /inset/, `${scheme} tabs tray is a recessed track`)
      assert.ok(!raised(paint.tabsTrack['box-shadow']) && raised(paint.tabActive['box-shadow']), `${scheme} active tab rises out of its track`)
      assert.equal(paint.indicator.display, 'none', `${scheme} active tab draws no bar at rest`)
      assert.equal(paint.fieldAfter, 'none', `${scheme} Zen paints no field focus bar`)
      assert.ok(Number(paint.activeLabel['font-weight']) > Number(paint.idleLabel['font-weight']), `${scheme} active tab carries a non-colour weight cue (${paint.activeLabel['font-weight']} vs ${paint.idleLabel['font-weight']})`)
      assert.ok(Number(paint.segmentActive['font-weight']) > Number(paint.segmentIdle['font-weight']), `${scheme} active segment carries a weight cue`)

      // Focus rings the whole control instead of underlining it.
      await page.focus('.q-field input')
      const focused = await read(page, '.q-field--focused .q-field__control', ['outline-width', 'outline-color', 'border-top-color'])
      assert.ok(parseFloat(focused['outline-width']) >= 1, `${scheme} field focus ring width ${focused['outline-width']}`)
      record(scheme, 'field focus ring', paintContrast(focused['outline-color'], opaque(paint.field['background-color'], `${scheme} focus`)), 3)

      // Error state never falls back to Quasar's native #c10015.
      await page.evaluate(() => window.zen.set({ error: true }))
      const error = await read(page, '.q-field--error .q-field__control', ['border-top-color'])
      assert.notDeepEqual(rgb(error['border-top-color']).slice(0, 3), [193, 0, 21], `${scheme} field error must not use the native #c10015`)
      record(scheme, 'field error boundary', paintContrast(error['border-top-color'], opaque(paint.field['background-color'], `${scheme} error`)), 3)
    } finally { await page.close() }
  }

  // Reading presentation: decorative depth and motion gone, boundaries intact.
  for (const [scheme, bodyClass] of [['light', 'ods-ui ods-variant-zen ods-theme-light ods-reading'], ['dark', 'ods-ui ods-variant-zen ods-theme-dark ods-reading']].filter(([scheme]) => only(scheme))) {
    const page = await mount(browser, bodyClass)
    try {
      const paint = await observe(page)
      await verifyPageLight(page, `reading ${scheme}`, true)
      await verifyFlat(page, `reading ${scheme}`)
      await verifyIconSegments(page, `reading ${scheme}`)
      await verifyNeighbours(page, `reading ${scheme}`, 'reading')
      await verifyRoleSwitches(page, `reading ${scheme}`)
      await verifyRoleSelection(page, `reading ${scheme}`, false)
      await verifyChrome(page, `reading ${scheme}`, false)
      await verifyDestinations(page, `reading ${scheme}`, false)
      verifyMenuMark(paint, `reading ${scheme}`)
      verifyFrost(paint, `reading ${scheme}`, false)
      for (const [label, sample] of [['button', paint.button], ['field', paint.field], ['tabs tray', paint.tabsTrack], ['menu', paint.menu], ['switch track', paint.toggleOff], ['checkbox well', paint.checkOff]]) {
        assert.deepEqual(layers(sample['box-shadow']), [], `reading ${scheme} ${label} must drop decorative depth`)
        assert.ok(parseFloat(sample['border-top-width']) >= 1, `reading ${scheme} ${label} must keep its boundary`)
        opaque(sample['background-color'], `reading ${scheme} ${label}`)
      }
      assert.ok(Number(paint.activeLabel['font-weight']) > Number(paint.idleLabel['font-weight']), `reading ${scheme} active tab keeps its weight cue`)
      // observe() closes the menu again, so reopen it before probing the portal.
      await page.evaluate(() => window.zen.set({ menu: true }))
      await page.waitForSelector('.q-menu', { state: 'visible' })
      const motion = await page.evaluate(() => ['#button', '.q-field__control', '.q-tab', '.q-menu'].map((selector) => {
        const computed = getComputedStyle(document.querySelector(selector))
        return `${computed.transitionProperty}/${computed.animationName}`
      }))
      for (const entry of motion) assert.equal(entry, 'none/none', `reading ${scheme} must remove motion, got ${entry}`)
    } finally { await page.close() }
  }
} finally { await browser.close() }

console.log(`Zen browser proof PASS: ${results.length} computed contrast observations across light/dark, plus reading-mode depth, motion, boundary and opacity checks.`)
