// Extracts the literal token leaves of the 0.12 Sass modules into DTCG JSON through a Sass function hook.
// Usage: node scripts/extract-012.mjs [--rewrite] [--ref <commit> | --overlay <file>...]
// Source: packages/quasar/src/tokens at --ref (default: the 0.12.1 port commit), never the rewritten core modules.
// --overlay replaces files of that tree by 0.12.x sync versions (ods-renamed, paths relative to src/tokens): `variants/_one.scss=/tmp/one.scss`.
// A leaf is a top-level variable whose first declaration references no other variable; its value is captured
// right after that declaration, with meta.inspect() as the exact Sass literal. --rewrite then points each such
// declaration at the generated module, once.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as sass from 'sass'
import { SASS_OPTIONS } from './build-tokens.mjs'

const ROOT = fileURLToPath(new URL('../', import.meta.url))
const SCSS = join(ROOT, 'scss/tokens')
const refArg = process.argv.indexOf('--ref')
export const REF = refArg > 0 ? process.argv[refArg + 1] : '89da8b0'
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
    out.push({ name: match[1], start: match.index, end: i + 1, rhs, isDefault: /!default\s*$/.test(rhs.trim()) })
    re.lastIndex = i + 1
  }
  return out
}

// Module functions are derivation, not values: a call to one keeps the declaration in Sass.
export function leaves(source) {
  const own = [...source.matchAll(/^@function\s+([\w-]+)/gm)].map((m) => m[1])
  const calls = (rhs) => own.some((name) => new RegExp(`(^|[^\\w.-])${name}\\(`).test(rhs))
  const seen = new Set()
  return declarations(source).filter((d) => {
    const first = !seen.has(d.name)
    seen.add(d.name)
    return first && !d.name.startsWith('_') && !d.name.startsWith('-') && !d.rhs.includes('$') && !calls(d.rhs)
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
  try {
    execFileSync('sh', ['-c', 'git archive "$1" | tar -x -C "$2"', 'sh', `${REF}:packages/quasar/src/tokens`, work], { cwd: join(ROOT, '../..') })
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
    const entry = MODULES.map(([path]) => `@use '${path.replace(/(^|\/)_/, '$1').replace(/\.scss$/, '')}' as m${MODULES.findIndex(([p]) => p === path)};`).join('\n')
    sass.compileString(entry, { ...SASS_OPTIONS, loadPaths: [work], functions })
    for (const [, fileName, module] of MODULES) (files[fileName] ??= {})[module] = groups[module] ?? {}
  } finally { rmSync(work, { recursive: true, force: true }) }
  return files
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = extract()
  for (const [name, content] of Object.entries(files)) {
    const out = join(ROOT, `tokens/${name}.tokens.json`)
    mkdirSync(join(out, '..'), { recursive: true })
    writeFileSync(out, `${JSON.stringify(content, null, 2)}\n`)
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
  console.log(Object.keys(files).map((name) => `tokens/${name}.tokens.json`).join('\n'))
}
