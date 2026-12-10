// Core token CSS on <html> attributes must resolve every token like the Quasar token layer on body classes,
// both evaluated on a single element.
// Usage: node scripts/test-tokens-browser.mjs (run after build:tokens and the Quasar build)
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import postcss from 'postcss'
import { compileEntry } from '../../quasar/scripts/css-partition.mjs'

const root = new URL('../', import.meta.url)
const { chromium } = createRequire(new URL('../../apps/gallery/package.json', root))('@playwright/test')

const tokenLayer = (css) => {
  const out = postcss.root()
  postcss.parse(css).each((node) => { if (node.type === 'atrule' && node.name === 'layer' && node.params === 'ods.tokens' && node.nodes) out.append(node.clone()) })
  return out.toString()
}
// :root rules move to body so both sides resolve every alias on one element (no inherited, stranded values).
const quasarCss = tokenLayer(compileEntry(new URL('../quasar/src/css/index.scss', root).pathname)).replaceAll(':root', 'body')
const coreCss = readFileSync(new URL('dist/css/tokens.css', root), 'utf8')
const names = [...new Set([...`${quasarCss}\n${coreCss}`.matchAll(/(--_?ods-[\w-]+)\s*:/g)].map((m) => m[1]))].sort()

const MIN_RESOLVED = 450
const VARIANT_FILES = ['win', 'ink', 'one', 'term', 'shadcn', 'zen', 'default', 'glass']
assert.ok(names.length >= 600, `only ${names.length} token names`)
const STATES = [
  { variant: null },
  ...['win', 'one', 'term', 'zen', 'glass', 'default'].map((variant) => ({ variant })),
  ...['charcoal', 'black', 'navy'].map((ink) => ({ variant: 'ink', attrs: { 'data-ods-ink': ink } })),
  ...['neutral', 'gray', 'zinc', 'stone', 'slate'].flatMap((palette) => [
    { variant: 'shadcn', attrs: { 'data-ods-shadcn-base-color': palette } },
    { variant: 'shadcn', attrs: { 'data-ods-shadcn-base-color': palette, 'data-ods-shadcn-accent': 'blue' } },
  ]),
]
const CONDITIONS = {
  desktop: { context: {}, media: [] },
  touch: { context: { isMobile: true, hasTouch: true }, media: [] },
  'forced-colors': { context: {}, media: [{ name: 'forced-colors', value: 'active' }] },
  'contrast-more': { context: {}, media: [{ name: 'prefers-contrast', value: 'more' }] },
  'reduced-transparency': { context: {}, media: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] },
}

async function measure(context, condition, css, quasar, states = STATES) {
  const page = await context.newPage()
  await page.setContent(`<!doctype html><html><head><style>${css}</style></head><body></body></html>`)
  if (condition.media.length) await (await context.newCDPSession(page)).send('Emulation.setEmulatedMedia', { features: condition.media })
  const out = await page.evaluate(([states, names, quasar]) => {
    const result = {}
    for (const state of states) {
      for (const scheme of ['light', 'dark']) {
        const el = quasar ? document.body : document.documentElement
        for (const attr of [...el.attributes]) el.removeAttribute(attr.name)
        if (quasar) {
          el.className = `ods-ui ods-theme-${scheme} body--${scheme}${state.variant ? ` ods-variant-${state.variant}` : ''}`
          el.setAttribute('data-ods-resolved', scheme)
        } else {
          el.setAttribute('data-ods-scheme', scheme)
          if (state.variant) el.setAttribute('data-ods-variant', state.variant)
        }
        for (const [name, value] of Object.entries(state.attrs ?? {})) el.setAttribute(name, value)
        const style = getComputedStyle(document.body)
        const key = `${state.variant ?? 'base'}${Object.values(state.attrs ?? {}).map((v) => `/${v}`).join('')} ${scheme}`
        result[key] = Object.fromEntries([...names, 'color-scheme'].map((name) => [name, style.getPropertyValue(name).trim()]))
      }
    }
    return result
  }, [states, names, quasar])
  await page.close()
  return out
}

const browser = await chromium.launch()
const failures = []
let compared = 0
try {
  for (const [label, condition] of Object.entries(CONDITIONS)) {
    const context = await browser.newContext(condition.context)
    const expected = await measure(context, condition, quasarCss, true)
    const combined = await measure(context, condition, coreCss, false)
    const files = []
    for (const file of VARIANT_FILES) {
      const states = STATES.filter((state) => (state.variant ?? 'default') === file)
      files.push(await measure(context, condition, readFileSync(new URL(`dist/css/variants/${file}.css`, root), 'utf8'), false, states))
    }
    await context.close()
    const perFile = Object.assign({}, ...files)
    if (Object.keys(perFile).length !== Object.keys(expected).length) failures.push(`${label}: variant files cover ${Object.keys(perFile).length} of ${Object.keys(expected).length} states`)
    for (const [source, actual] of [['tokens.css', combined], ['variant file', perFile]]) for (const [key, values] of Object.entries(expected)) {
      if (!actual[key]) { failures.push(`${label} ${key}: no ${source} measurement`); continue }
      for (const [side, set] of [['quasar', values], ['core', actual[key]]]) {
        const resolved = Object.entries(set).filter(([name, value]) => name.startsWith('--ods-') && value).length
        if (resolved < MIN_RESOLVED) failures.push(`${label} ${key} (${source}): only ${resolved} ${side} tokens resolve`)
      }
      for (const [name, value] of Object.entries(values)) {
        compared++
        if (actual[key][name] !== value) failures.push(`${label} ${key} ${name} (${source}): quasar ${JSON.stringify(value)} core ${JSON.stringify(actual[key][name])}`)
      }
    }
  }
} finally { await browser.close() }
console.log(`${compared} token values compared (${names.length} names × ${STATES.length * 2} states × ${Object.keys(CONDITIONS).length} conditions × tokens.css and the 8 variant files), ${failures.length} differ`)
if (process.env.ODS_PARITY_LOG) writeFileSync(process.env.ODS_PARITY_LOG, failures.join('\n'))
if (failures.length) { console.error(failures.slice(0, 40).join('\n')); process.exitCode = 1 }
