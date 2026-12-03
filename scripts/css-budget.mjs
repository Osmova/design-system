import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { compileEntry } from './css-partition.mjs'

const cssRoot = new URL('../src/css/', import.meta.url)
const names = (dir) => readdirSync(new URL(dir, cssRoot), { recursive: true })
  .filter((name) => name.endsWith('.scss')).sort().map((name) => `${dir}${name}`)
const budget = (paths) => {
  const source = paths.map((file) => readFileSync(new URL(file, cssRoot), 'utf8')).join('')
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
  return {
    lines: source.split('\n').length - 1,
    important: (code.match(/!\s*important/g) ?? []).length,
    doubled: [...code.matchAll(/\.(q-[\w-]+)\.\1(?![\w-])/g)].length,
  }
}
const size = (css) => ({ min: Buffer.byteLength(css), gzip: gzipSync(css, { level: 9 }).length })

export function reportEntry(name, full, parts) {
  console.log(`${name} (report-only): ${JSON.stringify(Object.fromEntries(Object.entries({ full, ...parts }).map(([key, css]) => [key, size(css)])))}`)
}

export function checkSourceAndExtensions() {
  const source = budget([...names('components/'), ...names('variants/'), ...names('').filter((name) => !name.includes('/'))])
  // Owner-approved 69 -> 70: one outline beats Quasar's !important native clear reset.
  // Owner-approved 70 -> 72 (0.12): the zen and ink button focus outlines beat QBtn's `no-outline` clear.
  const importantCap = 72
  console.log(`core source: ${JSON.stringify(source)}; lines report-only; important ≤ ${importantCap}, doubled = 0`)
  assert.ok(source.important <= importantCap, 'core important cap')
  assert.equal(source.doubled, 0, 'core doubled selector cap')
  // 0.11.0 reconciliation: +2 lines for the One/term window title inset (d686e04), measured 109/9650/1603 and 111/10044/1644.
  for (const [entry, lines, min, gzip] of [['qwindow', 109, 9650, 1603], ['qwindow.layered', 111, 10044, 1644]]) {
    const path = `extensions/${entry}.scss`
    const totals = { ...budget(['extensions/_qwindow-styles.scss', path]), ...size(compileEntry(new URL(path, cssRoot).pathname)) }
    console.log(`${entry}: ${JSON.stringify(totals)}; caps: ${lines} lines/${min} min/${gzip} gzip; important ≤ 4, doubled = 6`)
    assert.ok(totals.lines <= lines && totals.min <= min && totals.gzip <= gzip, `${entry} size cap`)
    assert.ok(totals.important <= 4, `${entry} important cap`)
    assert.equal(totals.doubled, 6, `${entry} owns the existing doubled action selectors`)
  }
}
