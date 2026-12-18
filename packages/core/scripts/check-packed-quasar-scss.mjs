// Compiles the SCSS-source exports of the packed Quasar tarball against the packed core tarball, outside the workspace.
// Bare specifiers resolve only through package exports, as Vite, webpack and the Sass pkg: importer resolve them.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as sass from 'sass'
import { isMain } from '../../../scripts/is-main.mjs'

const PACKAGES = fileURLToPath(new URL('../../', import.meta.url))

// Packs a workspace package with pnpm (workspace: ranges become versions) into <modules>/<name>.
export function installPacked(dir, modules) {
  const out = mkdtempSync(join(modules, '..', 'pack-'))
  const raw = execFileSync('pnpm', ['pack', '--json', '--pack-destination', out], { cwd: join(PACKAGES, dir), encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
  // Lifecycle scripts print first; pnpm's JSON report is the last block opening at column 0.
  const { name, filename } = JSON.parse(raw.slice(raw.lastIndexOf('\n{\n') + 1))
  execFileSync('tar', ['-xzf', filename, '-C', out])
  const target = join(modules, name)
  mkdirSync(dirname(target), { recursive: true })
  renameSync(join(out, 'package'), target)
  return target
}

// Resolves a bare specifier with Node's exports rules from the importing file; relative URLs stay with Sass.
export const exportsImporter = {
  findFileUrl(url, { containingUrl }) {
    if (url.startsWith('.') || url.includes(':') || !containingUrl) return null
    try {
      return pathToFileURL(createRequire(containingUrl).resolve(url))
    } catch {
      return null
    }
  },
}

if (isMain(import.meta.url)) {
  const root = mkdtempSync(join(tmpdir(), 'ods-packed-'))
  const failures = []
  let count = 0
  try {
    const modules = join(root, 'node_modules')
    mkdirSync(modules)
    const core = JSON.parse(readFileSync(join(installPacked('core', modules), 'package.json'), 'utf8'))
    const pkg = installPacked('quasar', modules)
    const manifest = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'))
    const range = manifest.dependencies?.['@osmova/design-system']
    if (range !== core.version) failures.push(`packed Quasar depends on @osmova/design-system ${range}, packed core is ${core.version}`)
    for (const [key, target] of Object.entries(manifest.exports)) {
      if (typeof target !== 'string' || !target.endsWith('.scss')) continue
      count++
      try {
        sass.compile(join(pkg, target), { importers: [exportsImporter], silenceDeprecations: ['if-function'] })
      } catch (error) { failures.push(`${key}: ${error.message.split('\n')[0]}`) }
    }
  } finally { rmSync(root, { recursive: true, force: true }) }
  if (failures.length) {
    console.error(`packed Quasar SCSS exports: ${failures.length} failure(s)\n${failures.join('\n')}`)
    process.exitCode = 1
  } else console.log(`packed Quasar SCSS exports: ${count}/${count} compile against the packed core through package exports`)
}
