// Packs core with its own pack script (prepack builds it), installs the tarball with the pinned Nuxt
// stack in a fresh directory, runs `nuxt generate` and the Playwright spec against the static output.
// The install is frozen to the committed lockfile unless --update-lock rewrites it.
// Usage: run-packed.mjs [--update-lock] [--keep] [-- <playwright args>]
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = fileURLToPath(new URL('../', import.meta.url))
const core = fileURLToPath(new URL('../../../packages/core/', import.meta.url))
const args = process.argv.slice(2)
const split = args.indexOf('--')
const flags = split === -1 ? args : args.slice(0, split)
const extra = split === -1 ? [] : args.slice(split + 1)
const updateLock = flags.includes('--update-lock')
const pkg = JSON.parse(readFileSync(join(app, 'package.json'), 'utf8'))
const releaseAge = readFileSync(join(core, '../../pnpm-workspace.yaml'), 'utf8').match(/^minimumReleaseAge:\s*(\d+)/m)?.[1]
const work = mkdtempSync(join(tmpdir(), 'ods-consumer-'))
const run = (cmd, argv) => execFileSync(cmd, argv, { cwd: work, stdio: 'inherit', env: { ...process.env, NUXT_TELEMETRY_DISABLED: '1' } })

try {
  assert.ok(releaseAge, 'minimumReleaseAge missing from the workspace settings')
  execFileSync('pnpm', ['pack', '--pack-destination', work], { cwd: core, stdio: ['ignore', 'ignore', 'inherit'] })
  renameSync(join(work, readdirSync(work).find((f) => f.endsWith('.tgz'))), join(work, 'core.tgz'))
  for (const entry of ['app', 'public', 'scripts', 'tests', 'nuxt.config.ts', 'package.json', 'playwright.config.ts', 'pnpm-lock.yaml']) {
    if (existsSync(join(app, entry))) cpSync(join(app, entry), join(work, entry), { recursive: true })
  }
  writeFileSync(join(work, 'pnpm-workspace.yaml'), [
    "packages: ['.']", `minimumReleaseAge: ${releaseAge}`,
    "onlyBuiltDependencies: ['esbuild', '@parcel/watcher', '@tailwindcss/oxide', 'vue-demi']", '',
  ].join('\n'))
  // The lockfile pins every dependency; only the integrity of the freshly packed core changes.
  const lock = join(work, 'pnpm-lock.yaml')
  if (existsSync(lock)) {
    const integrity = `sha512-${createHash('sha512').update(readFileSync(join(work, 'core.tgz'))).digest('base64')}`
    const entry = /('@osmova\/design-system@file:core\.tgz':\n {4}resolution: \{integrity: )sha512-[^,]+/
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
  run('pnpm', ['exec', 'playwright', 'test', ...extra])
} finally {
  if (flags.includes('--keep')) console.log(`fixture kept in ${work}`)
  else rmSync(work, { recursive: true, force: true })
}
