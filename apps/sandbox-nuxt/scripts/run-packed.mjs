// Packs core, installs the tarball with the pinned Nuxt stack in a fresh directory, builds the
// fixture twice (ODS and control) and runs the Playwright gates against both servers. The install
// is frozen to the committed lockfile unless --update-lock rewrites it.
// Usage: run-packed.mjs [--update-lock] [--update-inventory] [--keep] [--evidence <dir>] [-- <playwright args>]
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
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
const updateInventory = flags.includes('--update-inventory')
const evidence = flags.includes('--evidence') ? resolve(flags[flags.indexOf('--evidence') + 1]) : null
const pkg = JSON.parse(readFileSync(join(app, 'package.json'), 'utf8'))
const releaseAge = readFileSync(join(core, '../../pnpm-workspace.yaml'), 'utf8').match(/^minimumReleaseAge:\s*(\d+)/m)?.[1]
const work = mkdtempSync(join(tmpdir(), 'ods-nuxt-'))
const run = (cmd, argv, env = {}) => execFileSync(cmd, argv, { cwd: work, stdio: 'inherit', env: { ...process.env, NUXT_TELEMETRY_DISABLED: '1', ...env } })

try {
  assert.ok(releaseAge, 'minimumReleaseAge missing from the workspace settings')
  execFileSync('pnpm', ['pack', '--pack-destination', work], { cwd: core, stdio: ['ignore', 'ignore', 'inherit'] })
  renameSync(join(work, readdirSync(work).find((f) => f.endsWith('.tgz'))), join(work, 'core.tgz'))
  for (const entry of ['app', 'inventory', 'public', 'scripts', 'server', 'tests', 'nuxt.config.ts', 'package.json', 'playwright.config.ts', 'tsconfig.json', 'pnpm-lock.yaml']) {
    if (existsSync(join(app, entry))) cpSync(join(app, entry), join(work, entry), { recursive: true })
  }
  writeFileSync(join(work, 'pnpm-workspace.yaml'), [
    "packages: ['.']", `minimumReleaseAge: ${releaseAge}`,
    "onlyBuiltDependencies: ['esbuild', '@parcel/watcher', '@tailwindcss/oxide', 'vue-demi']", '',
  ].join('\n'))
  // The lockfile pins every dependency; only the integrity of the freshly packed core changes.
  const lock = join(work, 'pnpm-lock.yaml')
  const integrity = `sha512-${createHash('sha512').update(readFileSync(join(work, 'core.tgz'))).digest('base64')}`
  const entry = /('@osmova\/design-system@file:core\.tgz':\n {4}resolution: \{integrity: )sha512-[^,]+/
  assert.match(readFileSync(lock, 'utf8'), entry, 'core tarball entry missing from the sandbox lockfile')
  if (!updateLock) writeFileSync(lock, readFileSync(lock, 'utf8').replace(entry, `$1${integrity}`))
  run('pnpm', ['install', updateLock ? '--no-frozen-lockfile' : '--frozen-lockfile', '--prefer-offline'])
  const versions = {}
  for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
    versions[name] = JSON.parse(readFileSync(join(work, 'node_modules', name, 'package.json'), 'utf8')).version
    if (!version.startsWith('file:')) assert.equal(versions[name], version, `${name} resolved to ${versions[name]}`)
  }
  console.log(`fixture versions: ${JSON.stringify(versions)}`)
  if (updateLock) cpSync(join(work, 'pnpm-lock.yaml'), join(app, 'pnpm-lock.yaml'))
  run('pnpm', ['exec', 'nuxt', 'build'], { ODS_SANDBOX_CONTROL: '1' })
  renameSync(join(work, '.output'), join(work, '.output-control'))
  run('pnpm', ['exec', 'nuxt', 'build'])
  // Candidates from the installed sources (drift fails), then the browser gates (rendered ownership).
  run('node', ['scripts/inventory.mjs', ...(updateInventory ? ['--write'] : [])])
  run('pnpm', ['exec', 'playwright', 'test', ...extra], {
    ...(evidence ? { ODS_EVIDENCE: evidence } : {}),
    ...(updateInventory ? { ODS_INVENTORY_WRITE: '1' } : {}),
  })
  if (updateInventory) cpSync(join(work, 'inventory'), join(app, 'inventory'), { recursive: true })
} finally {
  if (flags.includes('--keep')) console.log(`fixture kept in ${work}`)
  else rmSync(work, { recursive: true, force: true })
}
