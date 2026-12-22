import { copyFileSync, writeFileSync } from 'node:fs'
import { createOdsKernel } from '../dist/runtime/kernel.js'
import { createOdsPolicy } from '../dist/runtime/policy.js'

const dist = new URL('../dist/', import.meta.url)
const sources = { KERNEL_SOURCE: createOdsKernel.toString(), POLICY_SOURCE: createOdsPolicy.toString() }
for (const [name, source] of Object.entries(sources)) {
  if (/<\/script|<!--/i.test(source)) throw new Error(`${name} contains "</script" or "<!--"; it cannot be inlined in a <script> tag`)
}
// A string survives consumer bundling (keepNames, minify) where Function#toString would not.
writeFileSync(new URL('bootstrap/kernel-source.js', dist), Object.entries(sources).map(([name, source]) => `export const ${name} = ${JSON.stringify(source)}\n`).join(''))
copyFileSync(new URL('../src/bootstrap/kernel-source.d.ts', import.meta.url), new URL('bootstrap/kernel-source.d.ts', dist))

const { themeBootstrapSource } = await import('../dist/bootstrap/index.js')
// Classic head script for strict CSP; options come from `data-ods-*` on <html>.
writeFileSync(new URL('bootstrap.js', dist), `${themeBootstrapSource(null)}\n`)
