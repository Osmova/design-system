// Run under flock /tmp/qds-playwright.lock after pnpm build.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, root, roles } from './browser-fixture.mjs'

// Architecture §2.2 and the explicit variant bindings in 127819f; not read from Sass.
// Each row: control sm/md/lg, field sm/md/lg/labeled/dense-labeled, list/menu/tab.
const sizes = {
  base: [[32, 40, 48, 32, 40, 56, 48, 40, 36, 32, 36], [40, 48, 56, 40, 48, 56, 56, 48, 44, 44, 44]],
  win: [[24, 32, 40, 24, 32, 40, 32, 24, 36, 32, 36], [32, 40, 48, 32, 40, 48, 40, 32, 44, 44, 44]],
  shadcn: [[32, 36, 40, 32, 36, 40, 36, 32, 36, 32, 36], [40, 44, 48, 40, 44, 48, 44, 40, 44, 44, 44]],
  default: [[32, 40, 48, 36, 46, 54, 46, 36, 36, 32, 36], [40, 48, 56, 36, 46, 54, 46, 36, 44, 44, 44]],
  one: [[40, 44, 48, 40, 48, 56, 48, 40, 48, 40, 44], [40, 44, 48, 40, 48, 56, 48, 40, 56, 48, 44]],
  ink: [[32, 40, 48, 32, 40, 56, 48, 40, 40, 36, 36], [40, 48, 56, 40, 48, 56, 56, 48, 44, 44, 44]],
  term: [[32, 40, 48, 32, 40, 56, 48, 40, 38, 32, 36], [40, 48, 56, 40, 48, 56, 56, 48, 44, 44, 44]],
  zen: [[32, 40, 48, 32, 40, 56, 48, 40, 44, 40, 36], [40, 48, 56, 40, 48, 56, 56, 48, 44, 44, 44]],
  glass: [[32, 40, 48, 32, 40, 56, 48, 40, 44, 36, 36], [40, 48, 56, 40, 48, 56, 56, 48, 44, 44, 44]],
}
const lengths = [
  ...['sm', 'md', 'lg'].map(size => `control-size-${size}`),
  ...['sm', 'md', 'lg', 'labeled', 'dense-labeled'].map(size => `field-size-${size}`),
  'list-item-min-height-value', 'menu-item-min-height-value', 'tab-min-height',
  ...['sm', 'md', 'lg'].map(size => `button-size-${size}`),
  'button-min-height', 'button-dense-min-height', 'button-round-size', 'compact-action-size',
  'list-item-min-height', 'menu-item-min-height', 'button-icon-gap', 'button-dense-icon-gap',
]
const winRadius = ['radius-control', 'radius-field', 'radius-box', 'row-radius', 'radius-item']
const winNative = ['#0f6cbd', '#424242', '#c08400', '#107c10', '#d13438', '#e8590c', '#616161']
const selectionPercent = { ink: 0, one: 12, term: 10, glass: 12 }
// Zen's hover and choice are colours of its palette, not a wash of black, white or the primary.
const zenStates = { light: ['#ece2e1', 'var(--ods-surface-focus-block)'], dark: ['#393a40', 'var(--ods-surface-focus-block)'] }
const browser = await chromium.launch()
const failures = []
let checked = 0
try {
  for (const coarse of [false, true]) for (const layered of [false, true]) {
    const page = await browser.newPage({ hasTouch: coarse, isMobile: coarse })
    for (const [variant, expected] of Object.entries(sizes)) {
      const prefix = layered ? 'layered/' : ''
      const file = variant === 'base' ? 'index.css' : `variants/${variant}.css`
      const css = readFileSync(new URL(`dist/css/${prefix}${file}`, root), 'utf8')
      const sheet = `${layered ? '@layer ods-important, quasar, ods;' : ''}${css}`
      const cls = variant === 'base' ? 'ods-ui' : `ods-ui ods-variant-${variant}`
      for (const mode of ['light', 'dark']) for (const custom of [false, true]) {
        const theme = `ods-theme-${mode}`
        const localDark = variant === 'default' && mode === 'light' ? '<section class="q-card--dark"><i></i></section>' : ''
        await page.setContent(`<style>${sheet}</style><body class="${custom ? '' : `${cls} ${theme} body--${mode}`}"><main class="${custom ? `${cls} ${theme}` : ''}"><i></i>${localDark}</main>${custom ? '' : '<aside><i></i></aside>'}</body>`)
        const wanted = expected[Number(coarse)]
        const [sm, md, lg] = wanted
        const button = variant === 'term' && !coarse ? 32 : md
        const gaps = [variant === 'win' ? 6 : 8, variant === 'base' || variant === 'shadcn' ? 6 : 4]
        const checkedLengths = variant === 'win' ? [...lengths, ...winRadius] : lengths
        const want = [...wanted, sm, md, lg, button, sm, button, md, wanted[8], wanted[9], ...gaps]
        if (variant === 'win') want.push(4, 4, 8, 4, 4)
        const actual = await page.evaluate(({ lengths, roles, selection, own, mode }) => {
          return [...document.querySelectorAll('main i, aside i')].map(probe => {
            probe.style.display = 'block'
            const width = lengths.map(name => {
              probe.style.width = `var(--ods-${name}, 3px)`
              return parseFloat(getComputedStyle(probe).width)
            })
            const style = getComputedStyle(probe)
            const values = prefix => roles.map(role => style.getPropertyValue(`${prefix}${role}`).trim())
            const paint = value => {
              probe.style.backgroundColor = value
              return style.backgroundColor
            }
            const states = selection == null && !own ? [] : ['hover', 'pressed', 'selected', 'disabled'].map(state => paint(`var(--ods-state-${state})`))
            const disabled = mode === 'light' ? 'rgba(0, 0, 0, .04)' : 'rgba(255, 255, 255, .04)'
            const expectedStates = selection == null && !own ? [] : (selection === 0 ? ['transparent', 'transparent', 'transparent', disabled] : [
              own?.[0] ?? (mode === 'light' ? 'rgba(0, 0, 0, .04)' : 'rgba(255, 255, 255, .06)'),
              mode === 'light' ? 'rgba(0, 0, 0, .08)' : 'rgba(255, 255, 255, .10)',
              own?.[1] ?? `color-mix(in srgb, var(--ods-color-primary) ${selection}%, transparent)`,
              disabled,
            ]).map(paint)
            return { width, native: values('--q-'), semantic: values('--ods-color-'), states, expectedStates, coarse: matchMedia('(pointer: coarse)').matches }
          })
        }, { lengths: checkedLengths, roles, selection: selectionPercent[variant], own: variant === 'zen' ? zenStates[mode] : null, mode })
        const context = `${prefix || 'unlayered/'}${variant}/${mode}/${coarse ? 'coarse' : 'fine'}/${custom ? 'custom' : 'body+portal'}`
        for (const [i, row] of actual.entries()) {
          assert.equal(row.coarse, coarse, `${context}: pointer emulation`)
          for (const [j, name] of checkedLengths.entries()) if (row.width[j] !== want[j]) failures.push(`${context}/${i} --ods-${name}: ${row.width[j]}px != ${want[j]}px`)
          const native = variant === 'win' ? winNative : row.semantic
          if (row.native.some((value, j) => !value || value.toLowerCase() !== native[j].toLowerCase())) {
            failures.push(`${context}/${i} expected --q-* ${native.join(', ')}, got ${row.native.join(', ')}`)
          }
          if (localDark && i === 1) {
            assert.equal(row.native[0], '#78a8ff', `${context}: local-dark native primary`)
            assert.equal(row.native[3], '#44dfa3', `${context}: local-dark native positive`)
          }
          if (row.states.some((value, j) => value !== row.expectedStates[j])) {
            failures.push(`${context}/${i} state hover/pressed/selected/disabled: ${row.states.join(' / ')} != ${row.expectedStates.join(' / ')}`)
          }
          if (!coarse && !layered && custom && row.states.length) console.log(`${variant}/${mode} hover/pressed/selected/disabled: ${row.states.join(' / ')}`)
          checked++
        }
      }
    }
    await page.close()
  }
} finally {
  await browser.close()
}
assert.deepEqual(failures, [], failures.join('\n'))
console.log(`token bindings and native role bridge: ${checked} scopes across both deliveries`)
