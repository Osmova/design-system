// Nuxt UI inventory candidates from the installed @nuxt/ui: every component template (its data-slot
// parts and child components) and its generated theme (slots, variant keys). Run in a built fixture
// (`.nuxt/ui` holds the themes). Default: fail when the version, source hash or candidates drift
// from `inventory/nuxt-ui.candidates.json`; `--write` regenerates it.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, posix, relative } from 'node:path'
import { pathToFileURL } from 'node:url'

const work = process.cwd()
const out = join(work, 'inventory/nuxt-ui.candidates.json')
const pkg = join(work, 'node_modules/@nuxt/ui')
const components = join(pkg, 'dist/runtime/components')
const themes = join(work, '.nuxt/ui')
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))
const sorted = (values) => [...new Set(values)].sort()

const version = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version
const vue = walk(components).filter((f) => f.endsWith('.vue')).sort()
const hash = createHash('sha256')
const inventory = { library: '@nuxt/ui', version, sourceHash: '', components: {} }

for (const file of vue) {
  const rel = relative(components, file).replaceAll('\\', '/')
  const src = readFileSync(file, 'utf8')
  hash.update(`${rel}\0${src}\0`)
  const themeName = src.match(/import theme from "#build\/ui\/([\w/-]+)"/)?.[1] ?? null
  const themeFile = themeName && join(themes, `${themeName}.ts`)
  const theme = themeFile && existsSync(themeFile) ? (await import(pathToFileURL(themeFile).href)).default : null
  if (themeFile && theme) hash.update(`${themeName}\0${readFileSync(themeFile, 'utf8')}\0`)
  inventory.components[rel.replace(/\.vue$/, '')] = {
    file: rel,
    theme: themeName,
    themeGenerated: Boolean(theme),
    // Literal `data-slot="x"` and the `$attrs['data-slot'] ?? 'x'` root form.
    dataSlots: sorted([...src.matchAll(/data-slot="(\w+)"/g), ...src.matchAll(/:data-slot="[^"]*'(\w+)'"/g)].map((m) => m[1])),
    children: sorted([...src.matchAll(/^import U\w+ from "(\.{1,2}\/[\w/.]+)\.vue";$/gm)].map((m) => posix.join(dirname(rel), m[1]))),
    slots: theme ? Object.keys(theme.slots ?? (theme.base !== undefined ? { base: 0 } : {})) : [],
    variants: theme ? Object.fromEntries(Object.entries(theme.variants ?? {}).map(([key, values]) => [key, Object.keys(values)])) : {},
    compoundVariants: theme?.compoundVariants?.length ?? 0,
  }
}
inventory.sourceHash = `sha256-${hash.digest('base64')}`
const text = `${JSON.stringify(inventory, null, 2)}\n`

if (process.argv.includes('--write')) {
  writeFileSync(out, text)
  console.log(`inventory: ${Object.keys(inventory.components).length} Nuxt UI ${version} components written`)
} else {
  assert.ok(existsSync(out), 'inventory/nuxt-ui.candidates.json is missing: run with --update-inventory')
  const committed = JSON.parse(readFileSync(out, 'utf8'))
  assert.equal(version, committed.version, `@nuxt/ui pin changed (${committed.version} -> ${version}): regenerate the inventory`)
  assert.equal(inventory.sourceHash, committed.sourceHash, `@nuxt/ui ${version} sources differ from the inventory: regenerate it`)
  assert.equal(text, readFileSync(out, 'utf8'), 'inventory candidates are stale: regenerate them')
  console.log(`inventory: ${Object.keys(inventory.components).length} Nuxt UI ${version} components match`)
}
