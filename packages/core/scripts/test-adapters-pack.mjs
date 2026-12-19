// Packs core and installs the tarball into fresh projects, with and without the tailwindcss peer.
// Usage: node scripts/test-adapters-pack.mjs (run after build; needs the npm registry)
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const core = fileURLToPath(new URL('../', import.meta.url))
const pkg = JSON.parse(readFileSync(join(core, 'package.json'), 'utf8'))
const ENTRIES = ['./tailwind', './tailwind/dark', './daisyui', './daisyui/cdn.css', './nuxt-ui', './nuxt-ui/theme.css', './css', './tokens.json',
  './nuxt-ui/skins/default', './nuxt-ui/skins/default.css', './nuxt-ui/skins/shadcn', './nuxt-ui/skins/shadcn.css']
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
const work = mkdtempSync(join(tmpdir(), 'ods-pack-'))

function project(name, deps) {
  const dir = join(work, name)
  mkdirSync(dir)
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name, private: true, type: 'module' }))
  run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts', '--prefer-offline', ...deps], dir)
  return dir
}

function resolveEntries(dir) {
  const script = `for (const e of ${JSON.stringify(ENTRIES)}) console.log(import.meta.resolve('@osmova/design-system' + e.slice(1)))`
  return run('node', ['--input-type=module', '-e', script], dir).trim().split('\n').map((url) => fileURLToPath(url))
}

try {
  run('pnpm', ['pack', '--pack-destination', work], core)
  const tarball = join(work, readdirSync(work).find((f) => f.endsWith('.tgz')))
  const listing = run('tar', ['-tzf', tarball])
  for (const file of ['tailwind/theme.css', 'tailwind/dark.css', 'daisyui/theme.css', 'daisyui/cdn.css', 'nuxt-ui/theme.css', 'dist/nuxt-ui/index.js', 'dist/css/tokens.css',
    'nuxt-ui/skins/default.css', 'nuxt-ui/skins/shadcn.css', 'dist/nuxt-ui/skins/default.js', 'dist/nuxt-ui/skins/shadcn.js']) assert.ok(listing.includes(`package/${file}\n`), file)

  const bare = project('without-peer', [tarball])
  assert.ok(!existsSync(join(bare, 'node_modules/tailwindcss')), 'tailwindcss was installed without being asked for')
  assert.ok(!existsSync(join(bare, 'node_modules/daisyui')), 'daisyui was installed without being asked for')
  const entries = resolveEntries(bare)
  for (const file of entries) assert.ok(existsSync(file), file)
  const cdn = readFileSync(entries[ENTRIES.indexOf('./daisyui/cdn.css')], 'utf8')
  assert.doesNotMatch(cdn, /@(theme|plugin|custom-variant|layer|import)/, 'cdn.css must be plain CSS')
  console.log('without the tailwindcss peer: install ok, every entry resolves, cdn.css is plain CSS')

  const tw = pkg.devDependencies.tailwindcss
  const full = project('with-peer', [tarball, `tailwindcss@${tw}`, `@tailwindcss/cli@${tw}`, `daisyui@${pkg.devDependencies.daisyui}`])
  for (const file of resolveEntries(full)) assert.ok(existsSync(file), file)
  writeFileSync(join(full, 'index.html'), '<div class="bg-ods-primary rounded-ods-field h-ods-control-md ods-win:order-1 ods-dark:order-2 dark:order-3 btn btn-primary"></div>')
  writeFileSync(join(full, 'input.css'), [
    '@import "@osmova/design-system/css";', '@import "tailwindcss";', '@plugin "daisyui" { themes: false; }',
    '@import "@osmova/design-system/tailwind";', '@import "@osmova/design-system/tailwind/dark";', '@import "@osmova/design-system/daisyui";',
  ].join('\n'))
  run(join(full, 'node_modules/.bin/tailwindcss'), ['-i', 'input.css', '-o', 'out.css', '--minify'], full)
  const out = readFileSync(join(full, 'out.css'), 'utf8')
  for (const expected of ['.bg-ods-primary{background-color:var(--ods-color-primary)}', '.h-ods-control-md{height:var(--ods-control-size-md)}',
    ':where([data-ods-variant=win],[data-ods-variant=win] *){order:1}', ':where([data-ods-scheme=dark],[data-ods-scheme=dark] *){order:3}',
    ':where(:root),[data-theme=ods]{--color-base-100:var(--ods-surface-0)', '@layer ods.tokens{:root{']) {
    assert.ok(out.includes(expected), expected)
  }
  assert.ok(/\.btn\{/.test(out), 'daisyUI components compiled')
  console.log(`with tailwindcss@${tw} and daisyui@${pkg.devDependencies.daisyui}: install ok, Tailwind CLI compiles the packed entries`)
} finally {
  rmSync(work, { recursive: true, force: true })
}
