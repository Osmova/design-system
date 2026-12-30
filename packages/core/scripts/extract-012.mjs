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
import { isMain } from '../../../scripts/is-main.mjs'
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

// Changed here on purpose since that release, so kept as it is and left out of --diff: the zen module, unless an overlay names it,
// the leaves below (from the released node, or undefined, and the current one), and Sass between `// own:` and `// end own` lines.
const OWN_MODULES = ['variants/_zen.scss']
const swap = (text) => text.replace(' sage,', ' focus, hover, shade,').replace(' lift-3,', ' lift-3, lift-4,').replace(' inset,', ' inset, inset-lift,')
const OWN_LEAVES = {
  '_default.scss': { kinds: (released, current) => current },
  'variants/_index.scss': { 'scheme-params': (released) => ({ ...released, $value: swap(released.$value), $extensions: { ods: { ...released.$extensions.ods, sass: swap(released.$extensions.ods.sass) } } }) },
}
const withoutOwn = (source) => source.replace(/^\/\/ own:.*\n[\s\S]*?^\/\/ end own$/gm, '')

// Same-length copy of a Sass source with comments blanked (and string contents masked), so scans see code only.
export function mask(source, { strings = true } = {}) {
  let out = ''
  for (let i = 0; i < source.length; i++) {
    const c = source[i]
    if (c === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2)
      const stop = end < 0 ? source.length : end + 2
      out += source.slice(i, stop).replace(/[^\n]/g, ' ')
      i = stop - 1
    } else if (c === '/' && source[i + 1] === '/') {
      const end = source.indexOf('\n', i)
      const stop = end < 0 ? source.length : end
      out += ' '.repeat(stop - i)
      i = stop - 1
    } else if (c === '"' || c === "'") {
      let j = i + 1
      while (j < source.length && source[j] !== c) j += source[j] === '\\' ? 2 : 1
      out += c + (strings ? source.slice(i + 1, j).replace(/[^\n]/g, '_') : source.slice(i + 1, j)) + (j < source.length ? c : '')
      i = j
    } else out += c
  }
  return out
}

// Top-level `$name: value [!default];` statements (outside any block, indentation allowed), split at the first `;` of code outside brackets.
export function declarations(source) {
  const code = mask(source), raw = mask(source, { strings: false })
  const out = []
  const re = /^[ \t]*\$([\w-]+)\s*:/gm
  let match, depth = 0, scanned = 0
  while ((match = re.exec(code))) {
    for (; scanned < match.index; scanned++) depth += '([{'.includes(code[scanned]) ? 1 : ')]}'.includes(code[scanned]) ? -1 : 0
    if (depth !== 0) continue
    let i = match.index + match[0].length
    for (let nested = 0; i < code.length; i++) {
      const c = code[i]
      if ('([{'.includes(c)) nested++
      else if (')]}'.includes(c)) nested--
      else if (c === ';' && nested === 0) break
    }
    const start = match.index + match[0].indexOf('$'), from = match.index + match[0].length
    const rhsCode = code.slice(from, i)
    out.push({ name: match[1], start, end: i + 1, rhs: source.slice(from, i), code: rhsCode, interpolated: raw.slice(from, i).includes('#{'), isDefault: /!default\s*$/.test(rhsCode.trim()) })
    re.lastIndex = scanned = i + 1
  }
  return out
}

// Calls to module or namespaced Sass functions are derivation, not values: they stay in Sass.
// String interpolation can hide a variable (a `!default` setting) from the scan, so a leaf candidate holding one fails.
export function leaves(source, label = 'Sass source') {
  // Sass names treat _ and - as the same character.
  const norm = (name) => name.replaceAll('_', '-')
  const own = new Set([...mask(source).matchAll(/^[ \t]*@function\s+([\w-]+)/gm)].map((m) => norm(m[1])))
  const calls = (rhs) => /[\w-]\.[\w-]+\(/.test(rhs) || [...rhs.matchAll(/(?<![\w.-])([\w-]+)\(/g)].some((m) => own.has(norm(m[1])))
  const seen = new Set()
  return declarations(source).filter((d) => {
    const first = !seen.has(d.name)
    seen.add(d.name)
    if (!first || d.name.startsWith('_') || d.name.startsWith('-') || d.code.includes('$') || calls(d.code)) return false
    if (d.interpolated) throw new Error(`${label}: $${d.name} uses #{...} inside a string, which would freeze any variable it reads; reference the variable outside a string (e.g. $font instead of '#{$font}') so the declaration stays in Sass`)
    return true
  })
}

const lastUse = (source) => {
  let end = 0
  for (const m of mask(source).matchAll(/^[ \t]*@(?:use|forward)\b[^;]*;/gm)) end = m.index + m[0].length
  return end
}

// Where `@use` goes in `out`: after the last import, or first when a leaf precedes an import.
const useAt = (source, found, out) => (found.some((leaf) => leaf.start < lastUse(source)) ? 0 : lastUse(out))

// Comments dropped and whitespace collapsed outside strings; string contents (outside #{...}) are kept verbatim.
export function squash(text) {
  const src = mask(text, { strings: false })
  let out = '', i = 0
  const code = (inner) => {
    for (let depth = 0; i < src.length;) {
      const c = src[i]
      if (inner && c === '}' && depth === 0) return
      if (/\s/.test(c)) { while (/\s/.test(src[i] ?? '')) i++; out += ' '; continue }
      if (c === '"' || c === "'") { string(c); continue }
      if (c === '{') depth++
      else if (c === '}') depth--
      out += c; i++
    }
  }
  const string = (quote) => {
    out += src[i++]
    while (i < src.length && src[i] !== quote) {
      if (src[i] === '\\') { out += src.slice(i, i + 2); i += 2 }
      else if (src.startsWith('#{', i)) { out += '#{'; i += 2; code(true); out += '}'; i++ }
      else out += src[i++]
    }
    if (i < src.length) out += src[i++]
  }
  code(false)
  return out.trim()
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

process.argv.forEach((flag, i) => {
  if (['--ref', '--src', '--overlay'].includes(flag) && !/^[^-]/.test(process.argv[i + 1] ?? '')) throw new Error(`${flag} needs a value`)
})
for (const [path, from] of OVERLAYS) {
  if (!from || !MODULES.some(([module]) => module === path)) throw new Error(`--overlay ${path}: not a token module (${MODULES.map(([m]) => m).join(', ')})`)
}
if (process.argv.includes('--diff') && process.argv.includes('--rewrite')) throw new Error('--diff never writes; drop --rewrite')

const strip = (key) => key.replace(/^(["'])(.*)\1$/, '$2')

export function extract() {
  const work = mkdtempSync(join(tmpdir(), 'ods-extract-'))
  const files = {}
  const inspected = {}
  const sources = {}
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
      sources[path] = source
      const helper = path.includes('/') ? '../ods-extract' : 'ods-extract'
      let out = source
      const found = leaves(source, path)
      for (const leaf of [...found].reverse()) {
        out = `${out.slice(0, leaf.end)}\n$_ods-extract-${leaf.name}: ods-extract.walk('${module}', '${leaf.name}', (), $${leaf.name});${out.slice(leaf.end)}`
      }
      const at = useAt(source, found, out)
      writeFileSync(file, at ? `${out.slice(0, at)}\n@use '${helper}';${out.slice(at)}` : `@use '${helper}';\n${out}`)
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
  return { files, sources }
}

// The core form of a module: each leaf declaration reads its generated value.
export function rewriteSource(path, source) {
  const found = leaves(source, path)
  if (!found.length) return source
  let out = source
  for (const leaf of [...found].reverse()) {
    out = `${out.slice(0, leaf.start)}$${leaf.name}: gen.$${leaf.name}${leaf.isDefault ? ' !default' : ''};${out.slice(leaf.end)}`
  }
  const at = useAt(source, found, out)
  const target = `${path.includes('/') ? '../' : ''}generated/${path.replace(/\.scss$/, '').replace(/(^|\/)_/, '$1')}`
  return at ? `${out.slice(0, at)}\n@use '${target}' as gen;${out.slice(at)}` : `@use '${target}' as gen;\n${out}`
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
    for (const [, name] of mask(source).matchAll(/\bgen\.\$([\w-]+)/g)) {
      if (!have.has(name)) errors.push(`scss/tokens/${path} reads gen.$${name}, which tokens/${fileName}.tokens.json does not define (no longer a literal leaf upstream?); move its declaration back into the Sass module`)
    }
  }
  if (errors.length) throw new Error(errors.join('\n'))
}

const leafMap = (files) => new Map(leavesOf(files).map(([path, node]) => [path, JSON.stringify([node.$type, node.$value, node.$extensions])]))
const topMap = (files) => new Map(MODULES.flatMap(([, file, module]) => Object.entries(files[file]?.[module] ?? {}).map(([name, node]) => [`${file}.${module}.${name}`, JSON.stringify(node)])))

if (isMain(import.meta.url)) {
  const current = readTokens()
  const { files: extracted, sources } = extract()
  const overlaid = new Set(OVERLAYS.map(([path]) => path))
  const scope = MODULES.filter(([path]) => (overlaid.size ? overlaid.has(path) : !OWN_MODULES.includes(path)))
  const files = structuredClone(current)
  for (const [path, fileName, module] of scope) {
    const group = (files[fileName] ??= {})[module] = extracted[fileName][module]
    for (const [name, own] of Object.entries(OWN_LEAVES[path] ?? {})) group[name] = own(group[name], current[fileName][module][name])
  }
  if (!process.argv.includes('--rewrite')) checkReads(files)
  // Upstream Sass outside the JSON (functions, derived maps) must already match the core module; comments and spacing are free.
  const sassChanges = process.argv.includes('--rewrite') ? [] : scope.map(([path]) => path).filter((path) => squash(rewriteSource(path, sources[path])) !== squash(withoutOwn(readFileSync(join(SCSS, path), 'utf8'))))
  if (process.argv.includes('--diff')) {
    const before = leafMap(current), after = leafMap(files)
    const changed = [...new Set([...before.keys(), ...after.keys()])].filter((key) => before.get(key) !== after.get(key))
    for (const key of changed) console.log(`${before.has(key) ? (after.has(key) ? 'changed' : 'removed') : 'added'} ${key}`)
    const tops = [topMap(current), topMap(files)]
    const reshaped = [...tops[1].keys()].filter((key) => tops[0].has(key) && tops[0].get(key) !== tops[1].get(key) && !changed.some((leaf) => leaf === key || leaf.startsWith(`${key}.`)))
    for (const key of reshaped) console.log(`reordered or re-keyed ${key}`)
    for (const path of sassChanges) console.log(`sass differs scss/tokens/${path}`)
    const total = changed.length + reshaped.length + sassChanges.length
    console.log(`${total} differences between the core token sources and ${REF}:${SRC}${overlaid.size ? ' + overlays' : ''} (${changed.length} leaves, ${reshaped.length} shapes, ${sassChanges.length} Sass modules)`)
    if (total) process.exitCode = 1
  } else {
    for (const [name, content] of Object.entries(files)) {
      const out = join(ROOT, `tokens/${name}.tokens.json`)
      mkdirSync(join(out, '..'), { recursive: true })
      writeFileSync(out, `${JSON.stringify(content, null, 2)}\n`)
    }
    console.log(Object.keys(files).map((name) => `tokens/${name}.tokens.json`).join('\n'))
    if (sassChanges.length) {
      console.error(`upstream Sass outside the JSON differs; merge it into: ${sassChanges.map((p) => `scss/tokens/${p}`).join(', ')}`)
      process.exitCode = 1
    }
  }
  if (process.argv.includes('--rewrite')) {
    for (const [path, , module] of MODULES) {
      const file = join(SCSS, path)
      const source = readFileSync(file, 'utf8')
      const out = rewriteSource(path, source)
      if (out === source) continue
      writeFileSync(file, out)
      console.log(`${path}: ${leaves(source, path).length} leaves -> ${module}`)
    }
  }
}
