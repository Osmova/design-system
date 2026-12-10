// Extracts the literal token leaves of the 0.12 Sass modules into DTCG JSON through a Sass function hook.
// Usage: node scripts/extract-012.mjs [--ref <commit>] [--src <dir in ref>] [--rename] [--overlay <path>=<file>...] [--diff] [--rewrite]
// Without --overlay every JSON source is re-extracted from the ref; with --overlay only the overlaid modules are
// re-extracted and merged into the current JSON. --diff compares instead of writing and fails on any difference.
// A leaf is the first top-level declaration of a public variable that references no variable and calls no module or
// namespaced function; its meta.inspect() value must round-trip through the JSON unchanged.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as sass from 'sass'
import { SASS_OPTIONS, leavesOf, readTokens, sassLiteral } from './build-tokens.mjs'
import { renameText } from '../../../scripts/rename-prefix.mjs'

const ROOT = fileURLToPath(new URL('../', import.meta.url))
const SCSS = join(ROOT, 'scss/tokens')
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback)
export const REF = arg('--ref', '89da8b0')
const SRC = arg('--src', 'packages/quasar/src/tokens')
const OVERLAYS = process.argv.flatMap((arg, i) => (process.argv[i - 1] === '--overlay' ? [arg.split('=')] : []))

// Sass module (relative to scss/tokens) -> DTCG file and group.
export const MODULES = [
  ['_default.scss', 'base', 'base'],
  ['_shadows.scss', 'base', 'shadows'],
  ['_roles.scss', 'base', 'roles'],
  ['variants/_index.scss', 'registry', 'registry'],
  ...['win', 'ink', 'one', 'term', 'shadcn', 'zen', 'default', 'glass'].map((id) => [`variants/_${id}.scss`, `variants/${id}`, id]),
]

// Top-level `$name: value [!default];` statements, split at the first `;` outside brackets and strings.
export function declarations(source) {
  const out = []
  const re = /^\$([\w-]+)\s*:/gm
  let match
  while ((match = re.exec(source))) {
    let depth = 0, quote = null, i = match.index + match[0].length
    for (; i < source.length; i++) {
      const c = source[i]
      if (quote) { if (c === quote && source[i - 1] !== '\\') quote = null; continue }
      if (c === '"' || c === "'") quote = c
      else if (c === '/' && source[i + 1] === '/' && depth === 0) i = source.indexOf('\n', i) - 1
      else if ('([{'.includes(c)) depth++
      else if (')]}'.includes(c)) depth--
      else if (c === ';' && depth === 0) break
    }
    const rhs = source.slice(match.index + match[0].length, i)
    const code = rhs.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    out.push({ name: match[1], start: match.index, end: i + 1, rhs, code, isDefault: /!default\s*$/.test(code.trim()) })
    re.lastIndex = i + 1
  }
  return out
}

// Calls to module or namespaced Sass functions are derivation, not values: they stay in Sass.
export function leaves(source) {
  const own = [...source.matchAll(/^@function\s+([\w-]+)/gm)].map((m) => m[1])
  const calls = (rhs) => /[\w-]\.[\w-]+\(/.test(rhs) || own.some((name) => new RegExp(`(^|[^\\w.-])${name}\\(`).test(rhs))
  const seen = new Set()
  return declarations(source).filter((d) => {
    const first = !seen.has(d.name)
    seen.add(d.name)
    return first && !d.name.startsWith('_') && !d.name.startsWith('-') && !d.code.includes('$') && !calls(d.code)
  })
}

const lastUse = (source) => {
  let end = 0
  for (const m of source.matchAll(/^@(?:use|forward)\b[^;]*;/gm)) end = m.index + m[0].length
  return end
}

const HELPER = `@use 'sass:list';
@use 'sass:map';
@use 'sass:meta';
@function walk($module, $name, $path, $value) {
  @if list.length($path) == 0 { $_: ods-top($module, $name, meta.inspect($value)); }
  @if meta.type-of($value) == 'map' {
    $_: ods-group($module, $name, $path);
    @each $k, $v in $value { $_: walk($module, $name, list.append($path, meta.inspect($k), comma), $v); }
    @return null;
  }
  @return ods-leaf($module, $name, $path, meta.inspect($value), $value);
}
`

const unitType = { px: 'dimension', rem: 'dimension', em: 'dimension', ms: 'duration', s: 'duration' }
export function dtcg(literal, value) {
  if (value instanceof sass.SassColor) return { $type: 'color', $value: literal }
  if (value instanceof sass.SassNumber) {
    const unit = value.numeratorUnits.get(0)
    if (value.numeratorUnits.size + value.denominatorUnits.size === 0) return { $type: 'number', $value: value.value }
    if (value.numeratorUnits.size === 1 && value.denominatorUnits.size === 0 && unitType[unit]) return { $type: unitType[unit], $value: { value: value.value, unit } }
  }
  if (value instanceof sass.SassBoolean) return { $type: 'boolean', $value: value.isTruthy }
  return { $type: 'string', $value: literal }
}

const strip = (key) => key.replace(/^(["'])(.*)\1$/, '$2')

export function extract() {
  const work = mkdtempSync(join(tmpdir(), 'ods-extract-'))
  const files = {}
  const inspected = {}
  try {
    execFileSync('sh', ['-c', 'git archive "$1" | tar -x -C "$2"', 'sh', `${REF}:${SRC}`, work], { cwd: join(ROOT, '../..') })
    if (process.argv.includes('--rename')) {
      for (const [path] of MODULES) writeFileSync(join(work, path), renameText(readFileSync(join(work, path), 'utf8')))
    }
    for (const [path, from] of OVERLAYS) writeFileSync(join(work, path), readFileSync(from))
    writeFileSync(join(work, '_ods-extract.scss'), HELPER)
    for (const [path, , module] of MODULES) {
      const file = join(work, path)
      const source = readFileSync(file, 'utf8')
      const helper = path.includes('/') ? '../ods-extract' : 'ods-extract'
      let out = source
      for (const leaf of leaves(source).reverse()) {
        out = `${out.slice(0, leaf.end)}\n$_ods-extract-${leaf.name}: ods-extract.walk('${module}', '${leaf.name}', (), $${leaf.name});${out.slice(leaf.end)}`
      }
      const at = lastUse(out)
      writeFileSync(file, `${out.slice(0, at)}\n@use '${helper}';${out.slice(at)}`)
    }
    const groups = {}
    const node = (module, name, path) => {
      let target = (groups[module] ??= {})
      for (const key of [name, ...path]) target = (target[strip(key)] ??= {})
      return target
    }
    const text = (value) => value.text
    const list = (value) => value.asList.toArray().map(text)
    const functions = {
      'ods-top($module, $name, $inspect)': ([module, name, inspect]) => {
        (inspected[text(module)] ??= {})[text(name)] = text(inspect)
        return sass.sassNull
      },
      'ods-group($module, $name, $path)': ([module, name, path]) => {
        const keys = list(path)
        const group = node(text(module), text(name), keys)
        if (keys.length && strip(keys.at(-1)) !== keys.at(-1)) group.$extensions = { ods: { key: keys.at(-1) } }
        return sass.sassNull
      },
      'ods-leaf($module, $name, $path, $literal, $value)': ([module, name, path, literal, value]) => {
        const keys = list(path)
        const token = node(text(module), text(name), keys)
        const ods = { sass: text(literal) }
        if (keys.length && strip(keys.at(-1)) !== keys.at(-1)) ods.key = keys.at(-1)
        Object.assign(token, dtcg(text(literal), value), { $extensions: { ods } })
        return sass.sassNull
      },
    }
    const entry = MODULES.map(([path], i) => `@use '${path.replace(/(^|\/)_/, '$1').replace(/\.scss$/, '')}' as m${i};`).join('\n')
    sass.compileString(entry, { ...SASS_OPTIONS, loadPaths: [work], functions })
    for (const [, fileName, module] of MODULES) (files[fileName] ??= {})[module] = groups[module] ?? {}
  } finally { rmSync(work, { recursive: true, force: true }) }
  roundTrip(files, inspected)
  return files
}

// Every extracted variable must regenerate to the same Sass value (map order, key types, nesting).
function roundTrip(files, inspected) {
  const lines = [], names = []
  for (const [, fileName, module] of MODULES) {
    for (const [name, node] of Object.entries(files[fileName][module])) {
      names.push([`${module}.$${name}`, inspected[module][name]])
      lines.push(`$_${lines.length}: ods-same(${lines.length}, meta.inspect((${sassLiteral(node)})));`)
    }
  }
  const errors = []
  const functions = { 'ods-same($index, $inspect)': ([index, inspect]) => {
    const [name, expected] = names[index.assertNumber().value]
    if (inspect.text !== expected) errors.push(`${name} does not round-trip:\n  source    ${expected}\n  generated ${inspect.text}`)
    return sass.sassNull
  } }
  sass.compileString(`@use 'sass:meta';\n${lines.join('\n')}`, { ...SASS_OPTIONS, functions })
  if (errors.length) throw new Error(`lossy extraction, keep these in Sass or change their shape:\n${errors.join('\n')}`)
}

// Every `gen.$name` a core module reads must exist in its JSON group.
export function checkReads(files) {
  const errors = []
  for (const [path, fileName, module] of MODULES) {
    const source = readFileSync(join(SCSS, path), 'utf8')
    const have = new Set(Object.keys(files[fileName]?.[module] ?? {}))
    for (const [, name] of source.matchAll(/\bgen\.\$([\w-]+)/g)) {
      if (!have.has(name)) errors.push(`scss/tokens/${path} reads gen.$${name}, which tokens/${fileName}.tokens.json does not define (no longer a literal leaf upstream?); move its declaration back into the Sass module`)
    }
  }
  if (errors.length) throw new Error(errors.join('\n'))
}

const leafMap = (files) => new Map(leavesOf(files).map(([path, node]) => [path, JSON.stringify([node.$type, node.$value, node.$extensions])]))

if (import.meta.url === `file://${process.argv[1]}`) {
  const current = readTokens()
  const extracted = extract()
  const overlaid = new Set(OVERLAYS.map(([path]) => path))
  const files = structuredClone(current)
  for (const [path, fileName, module] of MODULES) {
    if (overlaid.size && !overlaid.has(path)) continue
    ;(files[fileName] ??= {})[module] = extracted[fileName][module]
  }
  if (!process.argv.includes('--rewrite')) checkReads(files)
  if (process.argv.includes('--diff')) {
    const before = leafMap(current), after = leafMap(files)
    const changed = [...new Set([...before.keys(), ...after.keys()])].filter((key) => before.get(key) !== after.get(key))
    for (const key of changed) console.log(`${before.has(key) ? (after.has(key) ? 'changed' : 'removed') : 'added'} ${key}`)
    console.log(`${changed.length} leaf differences between tokens/*.tokens.json and ${REF}:${SRC}${overlaid.size ? ' + overlays' : ''}`)
    if (changed.length) process.exitCode = 1
  } else {
    for (const [name, content] of Object.entries(files)) {
      const out = join(ROOT, `tokens/${name}.tokens.json`)
      mkdirSync(join(out, '..'), { recursive: true })
      writeFileSync(out, `${JSON.stringify(content, null, 2)}\n`)
    }
    console.log(Object.keys(files).map((name) => `tokens/${name}.tokens.json`).join('\n'))
  }
  if (process.argv.includes('--rewrite')) {
    for (const [path, , module] of MODULES) {
      const file = join(SCSS, path)
      const source = readFileSync(file, 'utf8')
      const found = leaves(source)
      if (!found.length) continue
      let out = source
      for (const leaf of [...found].reverse()) {
        out = `${out.slice(0, leaf.start)}$${leaf.name}: gen.$${leaf.name}${leaf.isDefault ? ' !default' : ''};${out.slice(leaf.end)}`
      }
      const at = lastUse(out)
      const target = `${path.includes('/') ? '../' : ''}generated/${path.replace(/\.scss$/, '').replace(/(^|\/)_/, '$1')}`
      out = at ? `${out.slice(0, at)}\n@use '${target}' as gen;${out.slice(at)}` : `@use '${target}' as gen;\n${out}`
      writeFileSync(file, out)
      console.log(`${path}: ${found.length} leaves -> ${module}`)
    }
  }
}
