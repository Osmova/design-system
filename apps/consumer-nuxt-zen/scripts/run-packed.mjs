// Packs core with its own pack script (prepack builds it), installs the tarball from vendor/ with the
// pinned Nuxt stack in a fresh directory, runs `nuxt generate` and the Playwright spec against the
// static output. --controls then rebuilds without each of five lines (three imports, the two storage
// options) and requires the spec to fail on the matching assertion. Last, the files of skinned/ are laid over the
// app, which is rebuilt five times: first with zen on the css/variants/zen file it already had, the upgrade path from
// alpha.3; then with zen alone and with ink alone, to record how each looks, and with both, in each order, to compare.
// These four load css/base and their css/variant-only files. All five run skinned/tests only.
// The install is frozen to the committed lockfile unless --update-lock.
// Usage: run-packed.mjs [--update-lock] [--controls] [--keep] [--evidence <dir>] [--browsers chromium,firefox,webkit]
//   [-- <playwright args>]
// Only the four last apps run in the other browsers; the rest is Chromium.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = fileURLToPath(new URL('../', import.meta.url))
const core = fileURLToPath(new URL('../../../packages/core/', import.meta.url))
const args = process.argv.slice(2)
const split = args.indexOf('--')
const flags = split === -1 ? args : args.slice(0, split)
const extra = split === -1 ? [] : args.slice(split + 1)
const updateLock = flags.includes('--update-lock')
const evidence = flags.includes('--evidence') ? resolve(flags[flags.indexOf('--evidence') + 1]) : null
const browsers = flags.includes('--browsers') ? flags[flags.indexOf('--browsers') + 1].split(',') : ['chromium']
const project = (name) => `--project=${name}`
const pkg = JSON.parse(readFileSync(join(app, 'package.json'), 'utf8'))
const spec = pkg.dependencies['@osmova/design-system']
const releaseAge = readFileSync(join(core, '../../pnpm-workspace.yaml'), 'utf8').match(/^minimumReleaseAge:\s*(\d+)/m)?.[1]
const work = mkdtempSync(join(tmpdir(), 'ods-consumer-'))
const env = { ...process.env, NUXT_TELEMETRY_DISABLED: '1' }
const run = (cmd, argv) => execFileSync(cmd, argv, { cwd: work, stdio: 'inherit', env })

// Removing each line must fail the spec on its own assertion, not on anything else:
// [file, line, tests to run (-g), expected assertion].
const CONTROLS = [
  ['app/assets/main.css', '@osmova/design-system/nuxt-ui/theme.css', 'stored dark', '--ui-bg bridged on the first frame'],
  ['app/assets/main.css', '@fontsource-variable/albert-sans', 'stored dark', 'Albert Sans Variable loaded'],
  ['app/assets/main.css', '@osmova/design-system/tailwind"', 'stored dark', 'font-family stack'],
  ['app/ods.config.ts', 'allowedVariants:', 'the first frame is zen', 'the first frame is zen'],
  ['app/ods.config.ts', 'storageFallbacks:', 'the first frame is zen', 'the first frame is zen'],
]

try {
  assert.ok(releaseAge, 'minimumReleaseAge missing from the workspace settings')
  const tarball = spec.replace(/^file:/, '')
  mkdirSync(join(work, 'vendor'))
  execFileSync('pnpm', ['pack', '--pack-destination', join(work, 'vendor')], { cwd: core, stdio: ['ignore', 'ignore', 'inherit'] })
  assert.deepEqual(readdirSync(join(work, 'vendor')), [tarball.replace('vendor/', '')], `package.json expects ${spec}`)
  for (const entry of ['app', 'public', 'scripts', 'tests', 'nuxt.config.ts', 'package.json', 'playwright.config.ts', 'pnpm-lock.yaml']) {
    if (existsSync(join(app, entry))) cpSync(join(app, entry), join(work, entry), { recursive: true })
  }
  writeFileSync(join(work, 'pnpm-workspace.yaml'), [
    "packages: ['.']", `minimumReleaseAge: ${releaseAge}`,
    "onlyBuiltDependencies: ['esbuild', '@parcel/watcher', '@tailwindcss/oxide', 'vue-demi']", '',
  ].join('\n'))
  // The lockfile pins every dependency; only the integrity of the freshly packed core changes.
  const lock = join(work, 'pnpm-lock.yaml')
  if (existsSync(lock) && !updateLock) {
    const integrity = `sha512-${createHash('sha512').update(readFileSync(join(work, tarball))).digest('base64')}`
    const entry = new RegExp(`('@osmova/design-system@${spec.replace(/[.+]/g, '\\$&')}':\\n {4}resolution: \\{integrity: )sha512-[^,]+`)
    assert.match(readFileSync(lock, 'utf8'), entry, 'core tarball entry missing from the fixture lockfile')
    writeFileSync(lock, readFileSync(lock, 'utf8').replace(entry, `$1${integrity}`))
  } else assert.ok(updateLock, 'no lockfile: run with --update-lock once')
  run('pnpm', ['install', updateLock ? '--no-frozen-lockfile' : '--frozen-lockfile', '--prefer-offline'])
  const versions = {}
  for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
    versions[name] = JSON.parse(readFileSync(join(work, 'node_modules', name, 'package.json'), 'utf8')).version
    if (!version.startsWith('file:')) assert.equal(versions[name], version, `${name} resolved to ${versions[name]}`)
  }
  console.log(`fixture versions: ${JSON.stringify(versions)}`)
  if (updateLock) cpSync(lock, join(app, 'pnpm-lock.yaml'))
  run('pnpm', ['exec', 'nuxt', 'generate'])
  run('pnpm', ['exec', 'playwright', 'test', project('chromium'), ...extra])
  if (flags.includes('--controls')) {
    for (const [file, line, grep, expected] of CONTROLS) {
      const path = join(work, file)
      const original = readFileSync(path, 'utf8')
      assert.ok(original.includes(line), `${line} not in ${file}`)
      writeFileSync(path, original.split('\n').filter((l) => !l.includes(line)).join('\n'))
      run('pnpm', ['exec', 'nuxt', 'generate'])
      const res = spawnSync('pnpm', ['exec', 'playwright', 'test', project('chromium'), '-g', grep], { cwd: work, env, encoding: 'utf8' })
      const out = `${res.stdout}${res.stderr}`
      assert.notEqual(res.status, 0, `control without ${line}: the spec still passes`)
      assert.ok(out.includes(expected), `control without ${line}: failed, but not on "${expected}"\n${out}`)
      console.log(`control without ${line} (${file}): spec fails on "${expected}" as required`)
      writeFileSync(path, original)
    }
  }
  cpSync(join(app, 'skinned/app'), join(work, 'app'), { recursive: true })
  for (const spec of ['skin.spec.ts', 'pair.spec.ts', 'checkbox.spec.ts', 'regressions.spec.ts']) cpSync(join(app, 'skinned/tests', spec), join(work, 'tests', spec))
  if (evidence) env.ODS_EVIDENCE = evidence
  env.ODS_PAIR_REFERENCE = join(work, 'pair-reference')
  const main = join(work, 'app/assets/main.css')
  const plain = readFileSync(main, 'utf8')
  const base = '@import "@osmova/design-system/css/variants/zen";\n'
  assert.ok(plain.includes(base), 'main.css no longer imports css/variants/zen')
  // An alpha.3 app merges the zen skin only.
  const config = join(work, 'app/app.config.ts')
  const both = readFileSync(config, 'utf8')
  const single = both.replace(/^import .*skins\/ink'\n/m, '').replace('[zenSkin, inkSkin]', '[zenSkin]')
  assert.ok(!single.includes('ink'), 'app.config.ts still merges the ink skin')
  writeFileSync(config, single)
  writeFileSync(main, `${plain}@import "@osmova/design-system/nuxt-ui/skins/zen.css";\n`)
  console.log('skinned app: zen on css/variants/zen')
  run('pnpm', ['exec', 'nuxt', 'generate'])
  // This app has no ink: its tests run on the merged app below.
  run('pnpm', ['exec', 'playwright', 'test', project('chromium'), 'skin.spec.ts', 'checkbox.spec.ts', '--grep-invert', 'ink skin'])
  writeFileSync(config, both)
  for (const [order, specs] of [[['zen'], ['pair.spec.ts']], [['ink'], ['pair.spec.ts']], [['zen', 'ink'], ['skin.spec.ts', 'pair.spec.ts', 'checkbox.spec.ts', 'regressions.spec.ts']], [['ink', 'zen'], ['pair.spec.ts']]]) {
    const lines = (path) => order.map((v) => `@import "@osmova/design-system/${path(v)}";\n`).join('')
    writeFileSync(main, plain.replace(base, `@import "@osmova/design-system/css/base";\n${lines((v) => `css/variant-only/${v}`)}`) + lines((v) => `nuxt-ui/skins/${v}.css`))
    console.log(`skinned app: ${order.join(' then ')}`)
    run('pnpm', ['exec', 'nuxt', 'generate'])
    env.ODS_PAIR_ALONE = order.length === 1 ? order[0] : ''
    run('pnpm', ['exec', 'playwright', 'test', ...browsers.map(project), ...specs])
  }
} finally {
  if (flags.includes('--keep')) console.log(`fixture kept in ${work}`)
  else rmSync(work, { recursive: true, force: true })
}
