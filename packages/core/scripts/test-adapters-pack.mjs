// Packs core and installs the tarball into fresh projects, with and without the optional peers.
// Usage: node scripts/test-adapters-pack.mjs (run after build; needs the npm registry)
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const core = fileURLToPath(new URL('../', import.meta.url))
const pkg = JSON.parse(readFileSync(join(core, 'package.json'), 'utf8'))
const ENTRIES = ['./tailwind', './tailwind/dark', './daisyui', './daisyui/cdn.css', './nuxt-ui', './nuxt-ui/theme.css', './shadcn/theme.css', './unocss', './css', './css/base', './css/variants/zen', './css/variant-only/zen', './css/variant-only/ink', './tokens.json',
  './nuxt-ui/skins/default', './nuxt-ui/skins/default.css', './nuxt-ui/skins/ink', './nuxt-ui/skins/ink.css', './nuxt-ui/skins/shadcn', './nuxt-ui/skins/shadcn.css', './nuxt-ui/skins/zen', './nuxt-ui/skins/zen.css']
// `pnpm publish --dry-run` passes its flag down; the nested pack and installs must still write files.
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^p?npm_config_dry_run$/i.test(name)))
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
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
  for (const file of ['tailwind/theme.css', 'tailwind/dark.css', 'daisyui/theme.css', 'daisyui/cdn.css', 'nuxt-ui/theme.css', 'shadcn/theme.css', 'dist/unocss/index.js', 'dist/unocss/index.d.ts', 'dist/nuxt-ui/index.js', 'dist/css/tokens.css', 'dist/css/base.css', 'dist/css/variant-only/zen.css',
    'nuxt-ui/skins/checkbox.css', 'nuxt-ui/skins/default.css', 'nuxt-ui/skins/ink.css', 'nuxt-ui/skins/ink-pen.css', 'nuxt-ui/skins/shadcn.css', 'nuxt-ui/skins/zen.css', 'dist/nuxt-ui/skins/default.js', 'dist/nuxt-ui/skins/ink.js', 'dist/nuxt-ui/skins/shadcn.js', 'dist/nuxt-ui/skins/zen.js']) assert.ok(listing.includes(`package/${file}\n`), file)

  const bare = project('without-peer', [tarball])
  assert.ok(!existsSync(join(bare, 'node_modules/tailwindcss')), 'tailwindcss was installed without being asked for')
  assert.ok(!existsSync(join(bare, 'node_modules/daisyui')), 'daisyui was installed without being asked for')
  assert.ok(!existsSync(join(bare, 'node_modules/@unocss')), 'UnoCSS was installed without being asked for')
  assert.equal(run('node', ['--input-type=module', '-e', "import { presetOds } from '@osmova/design-system/unocss'; console.log(presetOds().name)"], bare).trim(), '@osmova/design-system')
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

  // The shadcn/ui bridge ahead of a stock globals.css.
  writeFileSync(join(full, 'index.html'), '<div class="bg-primary text-primary shadow-md dark:bg-input/30"></div>')
  writeFileSync(join(full, 'shadcn.css'), ['@import "@osmova/design-system/css";', '@import "tailwindcss";', '@import "@osmova/design-system/shadcn/theme.css";',
    '@theme inline { --color-primary: var(--primary); --color-input: var(--input); }', ':root { --primary: red; }', '.dark { --primary: blue; }'].join('\n'))
  run(join(full, 'node_modules/.bin/tailwindcss'), ['-i', 'shadcn.css', '-o', 'shadcn.out.css', '--minify'], full)
  const shadcnUi = readFileSync(join(full, 'shadcn.out.css'), 'utf8')
  for (const expected of ['.bg-primary{background-color:var(--primary)}', '.text-primary{color:var(--shadcn-ui-text-color-primary,var(--primary))}', '.shadow-md{--tw-shadow:var(--shadcn-ui-shadow-md,0 4px',
    'html[data-ods-variant]{--background:var(--ods-surface-0)', ':is([data-ods-scheme=dark] *)']) assert.ok(shadcnUi.includes(expected), expected)

  const uno = project('unocss', [tarball, ...['@unocss/core', '@unocss/preset-wind4'].map((name) => `${name}@${pkg.devDependencies[name]}`)])
  const script = `import { createGenerator } from '@unocss/core'
    import presetWind4 from '@unocss/preset-wind4'
    import { presetOds } from '@osmova/design-system/unocss'
    const uno = await createGenerator({ presets: [presetWind4(), presetOds()] })
    console.log((await uno.generate('bg-ods-primary h-ods-control-md ods-win:order-1 dark:order-3')).css)`
  const unoOut = run('node', ['--input-type=module', '-e', script], uno)
  for (const expected of ['.bg-ods-primary{background-color:color-mix(in srgb, var(--ods-color-primary)', '--spacing-ods-control-md: var(--ods-control-size-md)',
    ':is([data-ods-variant=win], [data-ods-variant=win] *){order:1;}', ':is([data-ods-scheme=dark], [data-ods-scheme=dark] *){order:3;}']) assert.ok(unoOut.includes(expected), expected)
  console.log(`with @unocss/preset-wind4@${pkg.devDependencies['@unocss/preset-wind4']}: install ok, the packed preset generates ODS utilities`)
  console.log(`with tailwindcss@${tw} and daisyui@${pkg.devDependencies.daisyui}: install ok, Tailwind CLI compiles the packed entries`)
} finally {
  rmSync(work, { recursive: true, force: true })
}
