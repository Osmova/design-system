// Compiles the SCSS-source exports of a packed Quasar tarball outside the workspace.
// Known red until P3c: the one-line forwards reach core by workspace-relative paths that a tarball does not contain.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as sass from 'sass'

const QUASAR = fileURLToPath(new URL('../../quasar/', import.meta.url))
const dir = mkdtempSync(join(tmpdir(), 'ods-packed-'))
const failures = []
try {
  const [{ filename }] = JSON.parse(execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', dir], { cwd: QUASAR, encoding: 'utf8' }))
  execFileSync('tar', ['-xzf', join(dir, filename), '-C', dir])
  const pkg = join(dir, 'package')
  symlinkSync(join(QUASAR, 'node_modules'), join(pkg, 'node_modules'))
  const exports = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).exports
  for (const [key, target] of Object.entries(exports)) {
    if (typeof target !== 'string' || !target.endsWith('.scss')) continue
    try {
      sass.compile(join(pkg, target), { loadPaths: [join(pkg, 'node_modules')], quietDeps: true, silenceDeprecations: ['if-function', 'import', 'global-builtin', 'color-functions', 'mixed-decls'] })
    } catch (error) { failures.push(`${key}: ${error.message.split('\n')[0]}`) }
  }
} finally { rmSync(dir, { recursive: true, force: true }) }
if (failures.length) {
  console.error(`packed Quasar SCSS exports: ${failures.length} unresolvable (known gap, P3c)\n${failures.join('\n')}`)
  process.exitCode = 1
} else console.log('packed Quasar SCSS exports compile')
