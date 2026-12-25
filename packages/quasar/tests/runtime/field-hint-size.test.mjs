import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { VARIANT_SCOPES } from '../../scripts/css-partition.mjs'
import { chromium, root } from './browser-fixture.mjs'

test('an override of --ods-field-hint-size on the body or a wrapper reaches hint and error text', async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    for (const delivery of ['', 'layered/']) for (const variant of VARIANT_SCOPES) {
      const css = readFileSync(new URL(`dist/css/${delivery}variants/${variant}.css`, root), 'utf8')
      for (const target of ['body', 'main']) {
        const style = (name) => (name === target ? ' style="--ods-field-hint-size: 20px"' : '')
        const field = (state) => `<div class="q-field ${state}"><div class="q-field__bottom">text</div></div>`
        await page.setContent(`<style>${css}</style><body class="ods-ui ods-theme-light ods-variant-${variant}"${style('body')}><main${style('main')}>${field('')}${field('q-field--error')}</main></body>`)
        const sizes = await page.locator('.q-field__bottom').evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).fontSize))
        // Win sets its own caption size for both texts.
        const expected = variant === 'win' ? '12px' : '20px'
        assert.deepEqual(sizes, [expected, expected], `${delivery}${variant}: override on ${target}`)
      }
    }
  } finally {
    await browser.close()
  }
})
