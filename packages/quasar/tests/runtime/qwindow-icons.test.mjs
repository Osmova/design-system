import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { Quasar } from 'quasar'
import { ppCornersOut, ppX } from 'quasar-extras-svg-icons/phosphor-icons-v2'
import { odsIconSet } from '@osmova/quasar-design-system/icons/quasar-icon-set'
import { odsLucideIconSet } from '@osmova/quasar-design-system/icons/lucide-icon-set'
import { OdsWindow } from '@osmova/quasar-design-system/qwindow'

const actions = ['embedded', 'close']
const userAgent = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

// An authored set with a partial state pair and a custom close glyph.
const customQds = {
  close: 'M10 10L20 20@@fill:currentColor',
  embedded: { off: 'M6 2L2 6@@fill:currentColor' },
}

async function render({ iconSet, windowProps = {} } = {}) {
  const ssrContext = { req: { headers: { 'user-agent': userAgent } } }
  const app = createSSRApp({
    render: () => h(OdsWindow, {
      modelValue: true,
      title: 'Proof',
      actions,
      ...windowProps,
    }),
  })

  app.use(Quasar, { iconSet: { ...odsIconSet, ...(iconSet ? { qds: iconSet } : {}) } }, ssrContext)
  return renderToString(app, ssrContext)
}

function pathData(icon) {
  return icon.split('@@')[0]
}

function buttons(html) {
  return [...html.matchAll(/<button[^>]*class="[^"]*ods-window__action[^"]*"[^>]*>([\s\S]*?)<\/button>/g)]
    .map((match) => ({
      key: match[0].match(/ods-window__action--([a-z]+)/)[1],
      label: match[0].match(/aria-label="([^"]*)"/)[1],
      markup: match[1],
    }))
}

function buttonFor(html, key, label) {
  const found = buttons(html).filter((item) => item.key === key && (label === undefined || item.label === label))
  assert.equal(found.length, 1, `expected exactly one ${key} button${label ? ` labelled ${label}` : ''}`)
  return found[0]
}

test('without a qds group, native and fallback actions use the Phosphor glyphs', async () => {
  const html = await render()

  assert.ok(buttonFor(html, 'embedded', 'Float').markup.includes(pathData(ppCornersOut)))
  assert.ok(buttonFor(html, 'close').markup.includes(pathData(ppX)))
})

test('the qds group overrides the rendered native action and fallback close independently', async () => {
  const html = await render({ iconSet: customQds })

  assert.ok(buttonFor(html, 'embedded', 'Float').markup.includes(pathData(customQds.embedded.off)))
  assert.ok(!buttonFor(html, 'embedded', 'Float').markup.includes(pathData(ppCornersOut)))
  assert.ok(buttonFor(html, 'close').markup.includes(pathData(customQds.close)))

  // A partial state pair without the active-state glyph falls back to Phosphor.
  const partial = await render({ iconSet: { embedded: { on: 'M1 1L2 2@@fill:currentColor' } } })
  assert.ok(buttonFor(partial, 'embedded', 'Float').markup.includes(pathData(ppCornersOut)))
})

test('the injected close fallback requires and honors the close action', async () => {
  const html = await render({ iconSet: customQds })
  const fallback = buttonFor(html, 'close')

  assert.ok(fallback.markup.includes(pathData(customQds.close)))

  const withoutClose = await render({ windowProps: { actions: ['embedded'] }, iconSet: customQds })
  assert.equal(buttons(withoutClose).some((item) => item.key === 'close'), false)
})

test('a non-string glyph never reaches the DOM and the Phosphor fallback stays', async () => {
  const html = await render({ iconSet: { close: 42, embedded: { off: 42 } } })

  assert.ok(buttonFor(html, 'close').markup.includes(pathData(ppX)))
  assert.ok(buttonFor(html, 'embedded', 'Float').markup.includes(pathData(ppCornersOut)))
})

test('the Lucide set drives the titlebar glyphs for both action render paths', async () => {
  const html = await render({ iconSet: odsLucideIconSet.qds })

  assert.ok(buttonFor(html, 'embedded', 'Float').markup.includes(pathData(odsLucideIconSet.qds.embedded.off)))
  assert.ok(buttonFor(html, 'close').markup.includes(pathData(odsLucideIconSet.qds.close)))
  assert.ok(!html.includes(pathData(ppX)))
})
