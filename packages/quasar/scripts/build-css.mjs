import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compileEntry, partitionCss } from './css-partition.mjs'
import { checkSourceAndExtensions, reportEntry } from './css-budget.mjs'

const ROOT = new URL('../', import.meta.url)
const OUT = fileURLToPath(new URL('dist/css/', ROOT))
const ENTRIES = [['index', ''], ['index.layered', 'layered/']]

const reportOnly = process.argv.includes('--budget')
checkSourceAndExtensions()
if (!reportOnly) rmSync(OUT, { recursive: true, force: true })
for (const [entry, prefix] of ENTRIES) {
  const full = compileEntry(fileURLToPath(new URL(`src/css/${entry}.scss`, ROOT)))
  const parts = partitionCss(full)
  reportEntry(entry, full, parts)
  if (reportOnly) continue
  mkdirSync(`${OUT}${prefix}variants`, { recursive: true })
  for (const [name, css] of Object.entries(parts)) {
    writeFileSync(name === 'core' ? `${OUT}${prefix}index.css` : `${OUT}${prefix}variants/${name}.css`, css)
  }
}
