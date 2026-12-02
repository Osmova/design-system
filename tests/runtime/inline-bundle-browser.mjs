// Shared bootstrap for the browser proofs that inject the compiled QDS bundle inline:
// Playwright from the gallery install, native Vue/Quasar, and src/css/index.scss.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { compile } from 'sass'

export const root = new URL('../../', import.meta.url)
const require = createRequire(import.meta.url)

export function inlineBundleBrowser(proof) {
  let chromium
  try { ({ chromium } = createRequire(new URL('examples/gallery/package.json', root))('@playwright/test')) }
  catch (cause) {
    throw new Error(`The ${proof} browser proof requires the full pnpm workspace install (including examples/gallery). Run pnpm install --frozen-lockfile, then pnpm -C examples/gallery exec playwright install chromium.`, { cause })
  }
  const assets = {
    vue: readFileSync(require.resolve('vue/dist/vue.global.prod.js'), 'utf8'),
    quasar: readFileSync(require.resolve('quasar/dist/quasar.umd.prod.js'), 'utf8'),
    quasarCss: readFileSync(require.resolve('quasar/dist/quasar.prod.css'), 'utf8'),
    // Sass emits a BOM and @charset, which are valid in a served stylesheet but
    // invalidate the first at-rule when the same bytes are injected into <style>;
    // without stripping them the whole :root token block is silently dropped.
    qds: compile(new URL('src/css/index.scss', root).pathname, {
      style: 'compressed', loadPaths: [new URL('node_modules/', root).pathname], silenceDeprecations: ['if-function'],
    }).css.replace(/^\uFEFF/, '').replace(/^@charset "[^"]*";/, ''),
  }
  return { chromium, assets }
}
