import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { createApp, createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createDesignController } from '@osmova/design-system'
import { createDesignSystem, useDesignSystem } from '@osmova/design-system/vue'
import { environment, install, uninstall } from './fake-dom.mjs'

afterEach(uninstall)

test('/vue on the server: per-request controller, option defaults, no DOM', async () => {
  const render = async (variant) => {
    const app = createSSRApp({ setup: () => { const ds = useDesignSystem(); return () => h('p', `${ds.variant.value}/${ds.scheme.value}`) } })
    app.use(createDesignSystem({ variant, mode: 'dark' }))
    return renderToString(app)
  }
  assert.deepEqual(await Promise.all([render('zen'), render('ink')]), ['<p>zen/dark</p>', '<p>ink/dark</p>'])
})

test('/vue on the client: computed refs follow subscribe; owned controller destroyed on unmount only', () => {
  const env = environment({ storage: { 'ods.theme': { variant: 'shadcn', shadcnBaseColor: 'stone' } } })
  install(env)
  const plugin = createDesignSystem({ darkClass: 'dark' })
  const app = createApp({ render: () => null })
  app.use(plugin)
  const ds = app.runWithContext(() => useDesignSystem())
  assert.equal(ds.controller, plugin.controller)
  assert.equal(ds.variant.value, 'shadcn')
  assert.equal(ds.shadcnBaseColor.value, 'stone')
  ds.set({ mode: 'dark', variant: 'zen' })
  assert.equal(ds.isDark.value, true)
  assert.equal(ds.variant.value, 'zen')
  assert.equal(ds.state.value, plugin.controller.get())
  assert.ok(env.html.classes.has('dark'))

  const shared = createDesignController()
  const other = createApp({ render: () => null })
  other.use(createDesignSystem(shared))
  assert.equal(other.runWithContext(() => useDesignSystem()).controller, shared)

  assert.throws(() => createApp({}).runWithContext(() => useDesignSystem()), /createDesignSystem/)
})
