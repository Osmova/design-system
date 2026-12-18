#!/usr/bin/env node
// Quasar part-level candidates from the installed Quasar source (development only, not published):
// every `.q-*` class in dist/quasar.css plus every `q-*` class name in the render functions of
// src/components/**, grouped by BEM block. Owners are the components whose render functions or Sass
// name the class. Every candidate starts `planned` on every variant; rendering confirms them later.
// Usage: catalog-parts.mjs [--check]   (writes or verifies catalog/parts-inventory.json)
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse, walk } from 'css-tree'
import { isMain } from '../../../scripts/is-main.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const QUASAR = join(ROOT, 'node_modules/quasar')
const OUTPUT = join(ROOT, 'catalog/parts-inventory.json')
export const VARIANTS = ['default', 'win', 'ink', 'one', 'term', 'shadcn', 'zen', 'glass']
// A class name inside a string: not preceded by a name character, ending on a letter or digit.
const CLASS = /(?<![\w-])q-[a-z0-9]+(?:(?:-{1,2}|__)[a-z0-9]+)*/g

const sha256 = (text) => createHash('sha256').update(text).digest('hex')

export function cssClasses(css) {
  const names = new Set()
  walk(parse(css), { visit: 'ClassSelector', enter(node) { if (node.name.startsWith('q-')) names.add(node.name) } })
  return names
}

// Class names in the string and template literals of a render-function source file; a name that
// runs on into `-`, `_` or `${` is completed at run time (`'q-btn--' + design`) and is skipped.
export function renderClasses(source) {
  const names = new Set()
  for (const [literal] of source.matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g)) {
    for (const match of literal.matchAll(CLASS)) {
      if (!/[-_$]/.test(literal[match.index + match[0].length] ?? '')) names.add(match[0])
    }
  }
  return names
}

export function bem(name) {
  const [blockAndElement, ...modifiers] = name.split('--')
  const [block, element] = blockAndElement.split('__')
  const kind = modifiers.length ? 'modifier' : element ? 'element' : 'block'
  return { block, element: element ? `${block}__${element}` : null, kind }
}

export function generate(quasar = QUASAR) {
  const version = JSON.parse(readFileSync(join(quasar, 'package.json'), 'utf8')).version
  const cssPath = join(quasar, 'dist/quasar.css')
  const css = readFileSync(cssPath, 'utf8')
  const componentsDir = join(quasar, 'src/components')
  const files = readdirSync(componentsDir, { recursive: true }).map((f) => f.split('\\').join('/'))
    .filter((f) => /\.(js|sass)$/.test(f)).sort()

  const owners = new Map()
  const rendered = new Set()
  const own = (name, component) => {
    if (!owners.has(name)) owners.set(name, new Set())
    owners.get(name).add(component)
  }
  const components = (file) => {
    const dir = join(componentsDir, dirname(file))
    return readdirSync(dir).filter((f) => /^Q\w+\.js$/.test(f)).map((f) => f.slice(0, -3))
  }
  let digest = ''
  for (const file of files) {
    const source = readFileSync(join(componentsDir, file), 'utf8')
    digest += `${file}\0${sha256(source)}\n`
    const name = basename(file).replace(/\.(js|sass)$/, '')
    const fileOwners = /^Q\w+$/.test(name) ? [name] : components(file)
    if (file.endsWith('.js')) {
      for (const cls of renderClasses(source)) {
        rendered.add(cls)
        fileOwners.forEach((component) => own(cls, component))
      }
    } else {
      for (const [, cls] of source.matchAll(/\.(q-[\w-]*\w)(?![\w-]|#\{)/g)) fileOwners.forEach((component) => own(cls, component))
    }
  }

  const fromCss = cssClasses(css)
  const names = [...new Set([...fromCss, ...rendered])].sort()
  const parts = names.map((name) => ({
    name,
    ...bem(name),
    sources: [fromCss.has(name) && 'css', rendered.has(name) && 'render'].filter(Boolean),
    // A modifier or element no source names whole is owned by its block's owners.
    owners: [...(owners.get(name) ?? owners.get(bem(name).block) ?? [])].sort(),
    disposition: 'planned',
  }))
  const count = (filter) => parts.filter(filter).length
  return {
    generator: 'packages/quasar/scripts/catalog-parts.mjs',
    quasar: {
      version,
      css: { path: relative(quasar, cssPath), sha256: sha256(css) },
      components: { path: relative(quasar, componentsDir), files: files.length, sha256: sha256(digest) },
    },
    variants: VARIANTS,
    note: 'Candidates from source; each disposition applies to every listed variant until rendered evidence splits it.',
    counts: {
      candidates: parts.length,
      css: fromCss.size,
      renderOnly: count((p) => !p.sources.includes('css')),
      blocks: new Set(parts.map((p) => p.block)).size,
      elements: new Set(parts.filter((p) => p.element).map((p) => p.element)).size,
      unowned: count((p) => p.owners.length === 0),
      planned: count((p) => p.disposition === 'planned'),
    },
    parts,
  }
}

if (isMain(import.meta.url)) {
  const text = `${JSON.stringify(generate(), null, 2)}\n`
  if (process.argv.includes('--check')) {
    let current = ''
    try { current = readFileSync(OUTPUT, 'utf8') } catch { /* missing counts as stale */ }
    if (current !== text) {
      console.error('catalog/parts-inventory.json is stale for the installed Quasar: run pnpm catalog:parts')
      process.exitCode = 1
    } else console.log(`parts inventory fresh: ${JSON.parse(text).counts.candidates} candidates`)
  } else {
    writeFileSync(OUTPUT, text)
    console.log(JSON.stringify(JSON.parse(text).counts))
  }
}
