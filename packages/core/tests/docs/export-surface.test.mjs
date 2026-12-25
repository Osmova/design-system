// The public import paths of both packages. Adding or removing one must update this list and the changelog.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const SURFACE = {
  core: [
    '.',
    './vue',
    './bootstrap.js',
    './tokens.json',
    './css',
    './css/variants/*',
    './scss',
    './scss/themes/default',
    './scss/themes/fallbacks',
    './scss/themes/osmova',
    './scss/themes/quasar-roles',
    './scss/themes/shadcn',
    './scss/themes/variant-emitter',
    './scss/tokens/default',
    './scss/tokens/roles',
    './scss/tokens/shadows',
    './scss/tokens/variants/index',
    './scss/tokens/variants/shadcn',
    './scss/tokens/variants/term',
    './scss/tokens/variants/win',
    './internal/scss/themes/default',
    './internal/scss/themes/fallbacks',
    './internal/scss/themes/osmova',
    './internal/scss/themes/quasar-roles',
    './internal/scss/themes/shadcn',
    './internal/scss/themes/variant-emitter',
    './internal/scss/tokens/default',
    './internal/scss/tokens/roles',
    './internal/scss/tokens/shadows',
    './internal/scss/tokens/variants/index',
    './internal/scss/tokens/variants/shadcn',
    './internal/scss/tokens/variants/term',
    './internal/scss/tokens/variants/win',
    './tailwind',
    './tailwind/dark',
    './tailwind/theme.css',
    './tailwind/dark.css',
    './daisyui',
    './daisyui/theme.css',
    './daisyui/cdn.css',
    './shadcn/theme.css',
    './unocss',
    './nuxt-ui',
    './nuxt-ui/theme.css',
    './nuxt-ui/skins/default.css',
    './nuxt-ui/skins/default',
    './nuxt-ui/skins/shadcn.css',
    './nuxt-ui/skins/shadcn',
    './nuxt-ui/skins/zen.css',
    './nuxt-ui/skins/zen',
    './package.json',
  ],
  quasar: [
    '.',
    './runtime',
    './tokens',
    './themes',
    './icons/quasar-icon-set',
    './icons/zen-icon-set',
    './icons/lucide-icon-set',
    './icons/ink-icon-set',
    './layout',
    './qwindow',
    './css',
    './css/layered',
    './css/variants/*',
    './css/layered/variants/*',
    './css/all',
    './css/all/layered',
    './css/extensions/qwindow',
    './css/extensions/qwindow/layered',
    './quasar-variables',
    './tokens/default',
    './themes/default',
    './themes/fallbacks',
    './fonts/shadcn.css',
    './fonts/inter.css',
    './fonts/open-sans.css',
    './fonts/selawik.css',
    './fonts/*',
  ],
}
// Paths from alpha.3 and earlier that stay as aliases.
const ALIASES = { './tailwind': './tailwind/theme.css', './tailwind/dark': './tailwind/dark.css', './daisyui': './daisyui/theme.css' }
const ADAPTERS = ['tailwind', 'daisyui', 'shadcn', 'unocss', 'nuxt-ui']

for (const [name, keys] of Object.entries(SURFACE)) {
  const root = new URL(`../../../${name}/`, import.meta.url)
  const { exports } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'))

  test(`${name}: the export keys are exactly the pinned list and every target exists`, () => {
    assert.deepEqual(Object.keys(exports).sort(), keys.toSorted())
    for (const [key, entry] of Object.entries(exports)) {
      for (const target of typeof entry === 'string' ? [entry] : Object.values(entry)) {
        assert.ok(existsSync(new URL(target.replace(/\*.*$/, ''), root)), `${key} -> ${target}`)
      }
    }
  })
}

test('core: an adapter stylesheet is imported by its file path, an adapter without extension is JavaScript', () => {
  const { exports } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
  for (const [alias, key] of Object.entries(ALIASES)) assert.equal(exports[alias], exports[key], alias)
  for (const [key, entry] of Object.entries(exports)) {
    if (!ADAPTERS.includes(key.split('/')[1]) || key in ALIASES) continue
    if (key.endsWith('.css')) assert.equal(entry, key)
    else assert.match(entry.import, /\.js$/, key)
  }
})
