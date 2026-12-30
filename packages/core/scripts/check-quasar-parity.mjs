// Quasar parity gates on the frozen legacy artifact list; checks generated Sass is fresh and builds the candidate CSS first.
// Usage: check-quasar-parity.mjs [--reference <commit>] [--token-reference <tag>]
// (i)  the @layer ods.tokens content of every variant file (unlayered and layered) equals the tokenReference release after the rename map;
// (ii) every frozen Quasar artifact is byte-identical to the build of the reference commit.
// Two declared differences (frozen-quasar-artifacts.json): the tokens whose names start with `newTokens`, wherever they are, and the rules
// scoped to the `redesigned` variant, in its own files and the extensions. Everything else is compared byte for byte.
// The frozen list must also equal the CSS the reference build publishes, so it cannot shrink with the core variant list.
// Extensions are compiled from source (they ship as SCSS); everything else is read from the fresh dist/css.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import { isMain } from '../../../scripts/is-main.mjs'
import { renameText } from '../../../scripts/rename-prefix.mjs'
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

// What of an artifact must equal the reference: all of it but the declared differences.
export function comparable(css, file, { redesigned, newTokens = [] } = {}) {
  let out = css
  for (const prefix of newTokens) out = out.replace(new RegExp(`\\s*${prefix}[\\w-]+:[^;{}]+;`, 'g'), '')
  if (!redesigned || !(file.startsWith('extensions/') || file.endsWith(`variants/${redesigned}.css`))) return out
  const own = new RegExp(`\\.ods-variant-${redesigned}(?![\\w-])`)
  const tree = postcss.parse(out)
  tree.walkRules((rule) => { if (rule.selectors.every((selector) => own.test(selector))) rule.remove() })
  // A block that held only such rules goes with them.
  for (let empty = true; empty;) {
    empty = false
    tree.walkAtRules((rule) => { if (rule.nodes?.length === 0) { rule.remove(); empty = true } })
  }
  return tree.toString()
}

const main = isMain(import.meta.url)
const frozen = JSON.parse(readFileSync(new URL('frozen-quasar-artifacts.json', import.meta.url), 'utf8'))
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined)
frozen.reference = arg('--reference') ?? frozen.reference
frozen.tokenReference = arg('--token-reference') ?? frozen.tokenReference
const bundles = ['index.css', ...VARIANTS.toSorted().map((v) => `variants/${v}.css`)]
const EXPECTED = [...bundles, ...bundles.map((f) => `layered/${f}`), 'extensions/qwindow.css', 'extensions/qwindow.layered.css']
if (main && JSON.stringify(frozen.files) !== JSON.stringify(EXPECTED)) throw new Error(`frozen list must be exactly:\n${EXPECTED.join('\n')}`)
const scratch = []
const quiet = { stdio: ['ignore', 'ignore', 'inherit'] }

// Builds a git tree's Quasar package into a scratch dir with the workspace node_modules; returns its package dir.
function buildRef(ref, subdir) {
  const dir = mkdtempSync(join(tmpdir(), `ods-ref-${ref.replace(/[^\w.-]/g, '_')}-`))
  scratch.push(dir)
  execFileSync('sh', ['-c', 'git archive "$1" | tar -x -C "$2"', 'sh', ref, dir], { cwd: REPO })
  const pkg = join(dir, subdir)
  symlinkSync(join(QUASAR, 'node_modules'), join(pkg, 'node_modules'))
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

const tokenLayer = (css) => {
  const out = []
  postcss.parse(css).each((node) => { if (node.type === 'atrule' && node.name === 'layer' && node.params === 'ods.tokens') out.push(node.toString()) })
  return out.join('\n')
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
  const reference = buildRef(frozen.reference, 'packages/quasar')
  const published = publishedArtifacts(reference)
  const inventory = inventoryErrors(frozen.files, published)
  failures.push(...inventory.map((error) => `inventory: ${error}`))
  console.log(`inventory: frozen list ${inventory.length ? 'differs from' : 'equals'} the ${published.length} CSS files published by ${frozen.reference}`)
  let same = 0
  for (const file of frozen.files) {
    const [expected, actual] = [reference, QUASAR].map((pkg) => comparable(artifact(pkg, file), file, frozen))
    if (expected === actual) same++
    else failures.push(`(ii) ${file}: ${firstDiff(expected, actual)}`)
  }
  console.log(`gate (ii): ${same}/${frozen.files.length} frozen artifacts byte-identical to ${frozen.reference}, but for ${frozen.newTokens.join('*, ')}* and the rules of ${frozen.redesigned}`)

  const legacy = buildRef(frozen.tokenReference, '.')
  const variantFiles = frozen.files.filter((file) => /^(layered\/)?variants\//.test(file))
  let layers = 0, decls = 0
  for (const file of variantFiles) {
    const emitted = tokenLayer(readFileSync(join(QUASAR, 'dist/css', file), 'utf8'))
    const expected = comparable(tokenLayer(renameText(readFileSync(join(legacy, 'dist/css', file), 'utf8'))), file, frozen)
    const actual = comparable(emitted, file, frozen)
    const count = (emitted.match(/--_?ods-[\w-]+:/g) ?? []).length
    decls += count
    if (count < 500) failures.push(`(i) ${file}: only ${count} token declarations`)
    else if (expected === actual) layers++
    else failures.push(`(i) ${file}: ${expected ? firstDiff(expected, actual) : 'no token layer'}`)
  }
  console.log(`gate (i): ${layers}/${variantFiles.length} variant token layers byte-identical to ${frozen.tokenReference} after the rename map (${decls} declarations)`)

  for (const dir of scratch) rmSync(dir, { recursive: true, force: true })
  if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1 }
}
