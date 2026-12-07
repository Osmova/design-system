import assert from 'node:assert/strict'
import { VARIANT_SCOPES } from './css-partition.mjs'
import { chromium, differences, mount, observe, SCHEMES } from '../tests/runtime/variant-bundles-browser.mjs'

const properties = ['color', 'background-color', 'background-image', 'border-color', 'border-width', 'border-radius', 'outline', 'outline-offset', 'box-shadow', 'text-decoration-color', 'font', 'height', 'min-height', 'width', 'padding', 'margin', 'gap', 'opacity', 'visibility', 'display', 'transform', 'clip-path', 'backdrop-filter', 'content', '--q-primary', '--q-accent', '--qds-stroke-focus', '--qds-field-border']
const browser = await chromium.launch()
const failures = []
let checked = 0
try {
  for (const profile of ['base', ...VARIANT_SCOPES]) for (const format of ['full', 'split']) {
    const file = profile === 'base' ? 'core' : profile
    for (const media of [
      {},
      { forcedColors: 'active' },
      { viewport: { width: 393, height: 900 }, isMobile: true, hasTouch: true },
    ]) {
      const pages = []
      try {
        pages.push(await mount(browser, 'unlayered', format === 'full' ? '/full.css' : `/${file}.css`, media))
        pages.push(await mount(browser, 'layered', format === 'full' ? '/full-layered.css' : `/layered/${file}.css`, media))
        for (const page of pages) await page.addStyleTag({ content: '*,*::before,*::after {transition:none!important;animation:none!important}' })
        for (const scheme of Object.keys(SCHEMES)) {
          const classes = `qds-ui ${SCHEMES[scheme]} ${profile === 'base' ? '' : `qds-variant-${profile}`}`
          const palettes = profile === 'shadcn' ? ['neutral', 'gray', 'zinc', 'stone', 'slate'] : ['neutral']
          for (const palette of palettes) {
            for (const page of pages) await page.evaluate((p) => {
              document.body.dataset.qdsShadcnBaseColor = p
              if (p === 'stone') document.body.dataset.qdsShadcnAccent = 'blue'
              else delete document.body.dataset.qdsShadcnAccent
            }, palette)
            for (const [state, action] of [
              ['rest', async (p) => { await p.mouse.move(0, 0); await p.evaluate(() => document.activeElement.blur()) }],
              ...(!media.hasTouch ? [
                ['hover', (p) => p.locator('.fx-btn-primary').hover({ force: true })],
                ['pressed', (p) => p.mouse.down()],
                ['focus', async (p) => { await p.mouse.up(); await p.mouse.move(0, 0); await p.locator('.fx-btn').focus(); await p.keyboard.press('Tab') }],
              ] : []),
            ]) {
              await Promise.all(pages.map(action))
              const [normal, layered] = await Promise.all(pages.map((p) => observe(p, classes, properties)))
              const rows = differences(layered, normal)
              checked++
              if (rows.length) failures.push(`${profile}/${format}/${scheme}/${palette}/${JSON.stringify(media)}/${state}: ${rows.length}; ${rows.slice(0, 4).join(' | ')}`)
            }
          }
        }
      } finally { await Promise.all(pages.map((p) => p.close())) }
    }
  }
} finally { await browser.close() }
console.log(`emitter parity: ${checked} computed state pairs; ${failures.length} mismatches`)
assert.equal(failures.length, 0, failures.join('\n'))
