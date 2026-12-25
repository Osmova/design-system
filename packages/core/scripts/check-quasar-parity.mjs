// Quasar parity gate against a v1 commit; checks generated Sass is fresh and builds the candidate CSS first.
// Usage: check-quasar-parity.mjs [--reference <v1 commit>]
// Every frozen Quasar artifact is byte-identical to the build of the reference commit; a changed token is reported by name.
// The frozen list must also equal the CSS the reference build publishes, so it cannot shrink with the core variant list.
// Extensions are compiled from source (they ship as SCSS); everything else is read from the fresh dist/css.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { isMain } from '../../../scripts/is-main.mjs'
import { VARIANTS } from './build-tokens.mjs'

const REPO = fileURLToPath(new URL('../../../', import.meta.url))
const QUASAR = join(REPO, 'packages/quasar')

// Published CSS of a built Quasar package: dist/css plus one file per extension entry.
export function publishedArtifacts(pkg) {
  const dist = readdirSync(join(pkg, 'dist/css'), { recursive: true }).map((f) => f.split('\\').join('/')).filter((f) => f.endsWith('.css'))
  const extensions = readdirSync(join(pkg, 'src/css/extensions')).filter((f) => /^[^_].*\.scss$/.test(f)).map((f) => `extensions/${f.replace(/\.scss$/, '.css')}`)
  return [...dist, ...extensions].sort()
}

export function inventoryErrors(files, published) {
  const errors = []
  const dupes = files.filter((f, i) => files.indexOf(f) !== i)
  if (dupes.length) errors.push(`duplicated in the frozen list: ${dupes.join(', ')}`)
  const missing = published.filter((f) => !files.includes(f)), extra = files.filter((f) => !published.includes(f))
  if (missing.length) errors.push(`published by the reference build but missing from the frozen list: ${missing.join(', ')}`)
  if (extra.length) errors.push(`in the frozen list but not published by the reference build: ${extra.join(', ')}`)
  return errors
}

const main = isMain(import.meta.url)
const frozen = JSON.parse(readFileSync(new URL('frozen-quasar-artifacts.json', import.meta.url), 'utf8'))
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined)
frozen.reference = arg('--reference') ?? frozen.reference
const bundles = ['index.css', ...VARIANTS.toSorted().map((v) => `variants/${v}.css`)]
const EXPECTED = [...bundles, ...bundles.map((f) => `layered/${f}`), 'extensions/qwindow.css', 'extensions/qwindow.layered.css']
if (main && JSON.stringify(frozen.files) !== JSON.stringify(EXPECTED)) throw new Error(`frozen list must be exactly:\n${EXPECTED.join('\n')}`)
const scratch = []
const quiet = { stdio: ['ignore', 'ignore', 'inherit'] }

// Builds a git tree's Quasar package into a scratch dir with the workspace node_modules; returns its package dir.
function buildRef(ref) {
  const dir = mkdtempSync(join(tmpdir(), `ods-ref-${ref.replace(/[^\w.-]/g, '_')}-`))
  scratch.push(dir)
  execFileSync('sh', ['-c', 'git archive "$1" | tar -x -C "$2"', 'sh', ref, dir], { cwd: REPO })
  const pkg = join(dir, 'packages/quasar')
  // The reference reads its own core, never the workspace one, or a core token change would cancel out.
  const modules = join(QUASAR, 'node_modules')
  mkdirSync(join(pkg, 'node_modules/@osmova'), { recursive: true })
  for (const name of readdirSync(modules)) if (name !== '@osmova') symlinkSync(join(modules, name), join(pkg, 'node_modules', name))
  symlinkSync(join(dir, 'packages/core'), join(pkg, 'node_modules/@osmova/design-system'))
  execFileSync('node', ['scripts/build-css.mjs'], { cwd: pkg, ...quiet })
  return pkg
}

const EXT = `import { compileEntry } from './scripts/css-partition.mjs'
process.stdout.write(compileEntry('src/css/extensions/' + process.argv[1] + '.scss'))`
function artifact(pkg, file) {
  const ext = file.match(/^extensions\/(.+)\.css$/)
  if (!ext) return readFileSync(join(pkg, 'dist/css', file), 'utf8')
  return execFileSync('node', ['--input-type=module', '-e', EXT, ext[1]], { cwd: pkg, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] })
}

// Declarations of the token layer, keyed by at-rule context, selector, name and occurrence.
function tokenDeclarations(css) {
  const out = new Map()
  postcss.parse(css).walkDecls(/^--/, (decl) => {
    const context = []
    for (let node = decl.parent; node.type !== 'root'; node = node.parent) context.unshift(node.type === 'rule' ? node.selector : `@${node.name} ${node.params}`)
    if (!context.includes('@layer ods.tokens')) return
    const base = `${decl.prop} in ${context.filter((part) => part !== '@layer ods.tokens').join(' > ')}`
    let key = base
    for (let n = 2; out.has(key); n++) key = `${base} (${n})`
    out.set(key, decl.value)
  })
  return out
}

export function tokenChanges(expected, actual) {
  const before = tokenDeclarations(expected), after = tokenDeclarations(actual)
  return [...new Set([...before.keys(), ...after.keys()])].filter((key) => before.get(key) !== after.get(key))
    .map((key) => `${key}: ${before.get(key) ?? '(absent)'} -> ${after.get(key) ?? '(absent)'}`)
}

function firstDiff(a, b) {
  let i = 0
  while (a[i] === b[i]) i++
  return `byte ${i}: expected ${JSON.stringify(a.slice(i, i + 60))}, got ${JSON.stringify(b.slice(i, i + 60))}`
}

if (main) {
  execFileSync('node', ['scripts/build-tokens.mjs', '--check'], { cwd: fileURLToPath(new URL('../', import.meta.url)), ...quiet })
  execFileSync('node', ['scripts/build-css.mjs'], { cwd: QUASAR, ...quiet })
  const failures = []
  const isV1 = execFileSync('git', ['ls-tree', '--name-only', frozen.reference, 'packages/core/tokens'], { cwd: REPO, encoding: 'utf8' }).trim()
  if (!isV1) throw new Error(`${frozen.reference} is not a v1 commit: it has no packages/core/tokens`)
  const reference = buildRef(frozen.reference)
  const published = publishedArtifacts(reference)
  const inventory = inventoryErrors(frozen.files, published)
  failures.push(...inventory.map((error) => `inventory: ${error}`))
  console.log(`inventory: frozen list ${inventory.length ? 'differs from' : 'equals'} the ${published.length} CSS files published by ${frozen.reference}`)
  let same = 0
  const tokens = new Map()
  for (const file of frozen.files) {
    const expected = artifact(reference, file), actual = artifact(QUASAR, file)
    if (expected === actual) same++
    else {
      failures.push(`${file}: ${firstDiff(expected, actual)}`)
      for (const change of tokenChanges(expected, actual)) tokens.set(change, (tokens.get(change) ?? 0) + 1)
    }
  }
  failures.push(...[...tokens].map(([change, count]) => `token ${change} [${count} file(s)]`))
  console.log(`parity: ${same}/${frozen.files.length} frozen artifacts byte-identical to ${frozen.reference}, ${tokens.size} token change(s)`)

  for (const dir of scratch) rmSync(dir, { recursive: true, force: true })
  if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1 }
}
