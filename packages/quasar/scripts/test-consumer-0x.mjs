#!/usr/bin/env node
// Installs the 0.x consumer fixture twice, outside the workspace:
// 1. as written, on the published 0.14.0 package: the build passes and the runtime writes a stored preference;
// 2. migrated with scripts/rename-prefix.mjs --dir, on the packed core and Quasar tarballs: the Node checks read
//    the 0.14.0 record unchanged, every SCSS export compiles from node_modules, and the Vite build passes.
// Usage: test-consumer-0x.mjs [--keep]   (needs the npm registry for 0.14.0 and the shared tools)
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renameText } from '../../../scripts/rename-prefix.mjs'

const QUASAR = fileURLToPath(new URL('..', import.meta.url))
const REPO = join(QUASAR, '../..')
const FIXTURE = join(QUASAR, 'tests/consumer-0x')
const BASELINE = '0.14.0'
const tool = (name) => JSON.parse(readFileSync(join(QUASAR, 'node_modules', name, 'package.json'), 'utf8')).version
const TOOLS = Object.fromEntries(['quasar', 'vue', 'sass', 'vite'].map((name) => [name, tool(name)]))
const keep = process.argv.includes('--keep')
const root = mkdtempSync(join(tmpdir(), 'ods-consumer-0x-'))
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
const log = (line) => console.log(`[consumer-0x] ${line}`)

function app(name, dependencies) {
  const dir = join(root, name)
  cpSync(FIXTURE, dir, { recursive: true })
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: `consumer-${name}`, private: true, type: 'module', dependencies }, null, 2))
  return dir
}

function install(dir) {
  run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts', '--loglevel=error'], dir)
}

// `--ods-surface-0` before (0.x spelling) and after the rename map.
const TOKEN = '--ods-surface-0'
const TOKEN_0X = JSON.parse(readFileSync(join(REPO, 'scripts/rename-map.json'), 'utf8')).rules
  .filter((rule) => rule.kind === 'custom-property').reduce((token, rule) => token.replace(rule.replace, rule.pattern), TOKEN)

function build(dir, token) {
  run(join(dir, 'node_modules/.bin/vite'), ['build', '--logLevel', 'warn'], dir)
  const assets = readdirSync(join(dir, 'dist/assets'))
  const css = assets.filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dir, 'dist/assets', f), 'utf8')).join('\n')
  const fonts = assets.filter((f) => f.endsWith('.woff2')).length
  if (!css.includes(token)) throw new Error(`${dir}: built CSS has no ${token}`)
  if (fonts === 0) throw new Error(`${dir}: built app emitted no font file`)
  return { cssBytes: css.length, fonts }
}

try {
  log(`tools ${JSON.stringify(TOOLS)}, root ${root}`)
  const v0 = app('v0', { '@osmova/quasar-design-system': BASELINE, ...TOOLS })
  install(v0)
  const storage = join(root, 'storage.json')
  log(`0.x write: ${run('node', ['ssr.mjs', 'write', storage], v0).trim()}`)
  log(`0.x vite build: ${JSON.stringify(build(v0, TOKEN_0X))}`)

  const packs = join(root, 'packs')
  mkdirSync(packs)
  const tarball = (pkg) => {
    const raw = run('pnpm', ['pack', '--json', '--pack-destination', packs], join(REPO, 'packages', pkg))
    return JSON.parse(raw.slice(raw.lastIndexOf('\n{\n') + 1)).filename
  }
  const core = tarball('core')
  const quasar = tarball('quasar')
  const v1 = app('v1', { '@osmova/design-system': `file:${core}`, '@osmova/quasar-design-system': `file:${quasar}`, ...TOOLS })
  run('node', [join(REPO, 'scripts/rename-prefix.mjs'), '--dir', v1], REPO)
  for (const file of ['src/main.js', 'src/app.scss', 'ssr.mjs']) {
    const text = readFileSync(join(v1, file), 'utf8')
    if (renameText(text) !== text) throw new Error(`the migration left a 0.x name in ${file}`)
  }
  install(v1)
  const installed = JSON.parse(readFileSync(join(v1, 'node_modules/@osmova/quasar-design-system/package.json'), 'utf8'))
  log(`1.x installed @osmova/quasar-design-system ${installed.version} with @osmova/design-system ${installed.dependencies['@osmova/design-system']}`)
  if (existsSync(join(v1, 'node_modules/@osmova/quasar-design-system/node_modules'))) throw new Error('npm nested a second core copy')
  log(`1.x read: ${run('node', ['ssr.mjs', 'read', storage], v1).trim()}`)

  const scss = Object.entries(installed.exports).filter(([, target]) => typeof target === 'string' && target.endsWith('.scss'))
  const sass = createRequire(join(v1, 'package.json'))('sass')
  for (const [key, target] of scss) {
    sass.compile(join(v1, 'node_modules/@osmova/quasar-design-system', target), { loadPaths: [join(v1, 'node_modules')], silenceDeprecations: ['if-function'], logger: sass.Logger.silent })
  }
  log(`1.x SCSS exports compiled with node_modules load paths: ${scss.length}/${scss.length}`)
  log(`1.x vite build: ${JSON.stringify(build(v1, TOKEN))}`)
  log('PASS')
} finally {
  if (keep) log(`kept ${root}`)
  else rmSync(root, { recursive: true, force: true })
}
