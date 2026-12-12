import { copyFileSync, writeFileSync } from 'node:fs'
import { createOdsKernel } from '../dist/runtime/kernel.js'

const dist = new URL('../dist/', import.meta.url)
const source = createOdsKernel.toString()
if (/<\/script|<!--/i.test(source)) throw new Error('kernel source contains "</script" or "<!--"; it cannot be inlined in a <script> tag')
// A string literal survives consumer bundling (keepNames, minify) where Function#toString would not.
writeFileSync(new URL('bootstrap/kernel-source.js', dist), `export const KERNEL_SOURCE = ${JSON.stringify(source)}\n`)
copyFileSync(new URL('../src/bootstrap/kernel-source.d.ts', import.meta.url), new URL('bootstrap/kernel-source.d.ts', dist))

const { themeBootstrapSource } = await import('../dist/bootstrap/index.js')
// Classic head script for strict CSP: same resolver as the controller, options read from `data-ods-*` on <html>.
writeFileSync(new URL('bootstrap.js', dist), `${themeBootstrapSource(null)}\n`)
