import { copyFileSync, writeFileSync } from 'node:fs'
import { transformSync } from 'esbuild'
import { createOdsKernel } from '../dist/runtime/kernel.js'
import { createOdsPolicy } from '../dist/runtime/policy.js'

const dist = new URL('../dist/', import.meta.url)
// Inlined in every HTML page, so minified. The assignment keeps esbuild from dropping an unused function.
// ES5 target: the minifier adds no newer syntax. Its output is part of the CSP hash apps allow: esbuild is
// pinned to an exact version, and the hashes are pinned in tests/runtime/variant-policy.test.mjs.
const minified = (fn) => {
  const code = transformSync(`x=${fn.toString()}`, { minify: true, target: 'es5' }).code.trim()
  if (!/^x=function\b.*\};$/.test(code)) throw new Error(`unexpected minified form of ${fn.name}`)
  return code.slice(2, -1)
}
const sources = { KERNEL_SOURCE: minified(createOdsKernel), POLICY_SOURCE: minified(createOdsPolicy) }
for (const [name, source] of Object.entries(sources)) {
  if (/<\/script|<!--/i.test(source)) throw new Error(`${name} contains "</script" or "<!--"; it cannot be inlined in a <script> tag`)
}
// A string survives consumer bundling (keepNames, minify) where Function#toString would not.
writeFileSync(new URL('bootstrap/kernel-source.js', dist), Object.entries(sources).map(([name, source]) => `export const ${name} = ${JSON.stringify(source)}\n`).join(''))
copyFileSync(new URL('../src/bootstrap/kernel-source.d.ts', import.meta.url), new URL('bootstrap/kernel-source.d.ts', dist))

const { themeBootstrapSource } = await import('../dist/bootstrap/index.js')
// Classic head script for strict CSP; options come from `data-ods-*` on <html>.
writeFileSync(new URL('bootstrap.js', dist), `${themeBootstrapSource(null)}\n`)
