// Node checks of the core token pipeline (run after build:tokens and the Quasar CSS build).
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import * as sass from 'sass'
import { SASS_OPTIONS, VARIANTS, checkOrphans, generateSass, ownerOf, readTokens, sassLiteral, tokenNames } from './build-tokens.mjs'
import { declarations, leaves, mask, rewriteSource, squash } from './extract-012.mjs'
import { ZEN_PALETTES } from '../dist/index.js'
import { comparable, inventoryErrors, publishedArtifacts } from './check-quasar-parity.mjs'
import { renameText } from '../../../scripts/rename-prefix.mjs'

const root = new URL('../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const compile = (source) => sass.compileString(source, { ...SASS_OPTIONS, loadPaths: [fileURLToPath(root)] }).css

test('generated Sass is fresh', () => {
  for (const [path, content] of Object.entries(generateSass(readTokens()))) assert.equal(read(path), content, path)
})

test('the Quasar build and publish check run the freshness check before compiling', () => {
  const { scripts } = JSON.parse(read('../quasar/package.json'))
  assert.equal(scripts['check:tokens'], 'pnpm -C ../core check:tokens')
  for (const name of ['build', 'prepare', 'verify:publish']) assert.match(scripts[name], /^pnpm check:tokens && /, name)
  assert.equal(JSON.parse(read('package.json')).scripts['check:tokens'], 'node scripts/build-tokens.mjs --check')
})

// Adapter-internal Sass keys: a key added or removed must update this list.
const SCSS_EXPORTS = {
  './scss': './scss/_index.scss',
  './scss/themes/default': './scss/themes/default.scss',
  './scss/themes/fallbacks': './scss/themes/fallbacks.scss',
  './scss/themes/osmova': './scss/themes/_osmova.scss',
  './scss/themes/quasar-roles': './scss/themes/_quasar-roles.scss',
  './scss/themes/shadcn': './scss/themes/_shadcn.scss',
  './scss/themes/variant-emitter': './scss/themes/_variant-emitter.scss',
  './scss/tokens/default': './scss/tokens/_default.scss',
  './scss/tokens/roles': './scss/tokens/_roles.scss',
  './scss/tokens/shadows': './scss/tokens/_shadows.scss',
  './scss/tokens/variants/index': './scss/tokens/variants/_index.scss',
  './scss/tokens/variants/shadcn': './scss/tokens/variants/_shadcn.scss',
  './scss/tokens/variants/term': './scss/tokens/variants/_term.scss',
  './scss/tokens/variants/win': './scss/tokens/variants/_win.scss',
}

test('the ./scss export keys are exactly the pinned list, and the Quasar forwards use each one', () => {
  const { exports } = JSON.parse(read('package.json'))
  const scss = Object.fromEntries(Object.entries(exports).filter(([key]) => key === './scss' || key.startsWith('./scss/')))
  assert.deepEqual(scss, SCSS_EXPORTS)
  for (const target of Object.values(scss)) assert.ok(readFileSync(new URL(target, root)), target)
  const forwarded = execFileSync('grep', ['-rhoE', "@forward '@osmova/design-system/scss[^']*'", fileURLToPath(new URL('../quasar/src', root))], { encoding: 'utf8' })
    .trim().split('\n').map((line) => `.${line.slice("@forward '@osmova/design-system".length, -1)}`)
  assert.deepEqual([...new Set(forwarded)].sort(), Object.keys(SCSS_EXPORTS).filter((key) => key !== './scss').sort())
})

test('the unknown-key guards reject a bad key coming from the JSON source', () => {
  const term = structuredClone(readTokens()['variants/term'].term.values)
  term['bogus-slot'] = { $type: 'number', $value: 1, $extensions: { ods: { sass: '1' } } }
  assert.throws(() => compile(`@use 'scss/tokens/variants/term' with ($values: ${sassLiteral(term)}); @use 'scss/tokens/variants/index';`), /Unknown term key: bogus-slot/)
  const paint = structuredClone(readTokens()['variants/term'].term.values)
  paint.light['bogus-paint'] = { $type: 'color', $value: '#000', $extensions: { ods: { sass: '#000' } } }
  assert.throws(() => compile(`@use 'scss/tokens/variants/term' with ($values: ${sassLiteral(paint)}); @use 'scss/tokens/variants/index';`), /Unknown term light key: bogus-paint/)
})

test('an unknown emitter scope fails', () => {
  assert.throws(() => compile(`@use 'scss/scope' with ($scope: bogus);`), /Unknown \$scope: bogus/)
})

test('the manifest lists exactly the Quasar token-layer public names', () => {
  const manifest = JSON.parse(read('dist/tokens/manifest.json'))
  const quasar = new Set()
  for (const variant of VARIANTS) {
    postcss.parse(read(`../quasar/dist/css/variants/${variant}.css`)).walkDecls(/^--ods-/, (decl) => {
      for (let node = decl.parent; node; node = node.parent) if (node.name === 'layer' && node.params === 'ods.tokens') { quasar.add(decl.prop); return }
    })
  }
  assert.equal(manifest.count, 562)
  assert.deepEqual(manifest.tokens.map((t) => t.name), [...quasar].sort())
  assert.deepEqual(JSON.parse(read('tokens/ods-tokens.json')), manifest.tokens.map((t) => t.name))
  assert.deepEqual([...read('src/tokens.ts').matchAll(/'(--ods-[\w-]+)'/g)].map((m) => m[1]), manifest.tokens.map((t) => t.name))
  assert.equal(manifest.tokens.filter((t) => t.$extensions?.ods.contract === 'component').length, 148)
  assert.deepEqual(manifest.tokens.filter((t) => t.$extensions?.ods.hook).map((t) => t.name), ['--ods-card-shadow-value'])
})

const declarationSet = (css, layer) => {
  const out = new Map()
  postcss.parse(css).walkDecls((decl) => {
    if (layer) {
      let inside = false
      for (let node = decl.parent; node; node = node.parent) if (node.name === 'layer' && node.params === 'ods.tokens') inside = true
      if (!inside) return
    }
    const key = `${decl.prop}:${decl.value}`
    out.set(key, (out.get(key) ?? 0) + 1)
  })
  return out
}

test('every core variant file holds exactly the declarations of the Quasar token layer for that variant', () => {
  for (const variant of VARIANTS) {
    const core = declarationSet(read(`dist/css/variants/${variant}.css`))
    const quasar = declarationSet(read(`../quasar/dist/css/variants/${variant}.css`), true)
    assert.ok(quasar.size >= 500, `${variant}: ${quasar.size} Quasar declarations`)
    assert.deepEqual([...core].sort(), [...quasar].sort(), variant)
  }
})

const ruleSet = (css, keep = () => true) => {
  const out = []
  postcss.parse(css).walkDecls((decl) => {
    const context = []
    for (let node = decl.parent; node.type !== 'root'; node = node.parent) context.unshift(node.type === 'rule' ? node.selectors.filter(keep).join(',') : `@${node.name} ${node.params}`)
    if (decl.parent.selectors.some(keep)) out.push(`${context.join(' > ')} { ${decl.prop}: ${decl.value} }`)
  })
  return out.sort()
}

test('every core variant file holds the combined stylesheet rules it owns, selectors included', () => {
  const all = read('dist/css/tokens.css')
  for (const variant of VARIANTS) {
    const owned = (selector) => [null, variant].includes(ownerOf(selector))
    assert.deepEqual(ruleSet(read(`dist/css/variants/${variant}.css`)), ruleSet(all, owned), variant)
  }
})

test('base.css and the variant-only files split the combined stylesheet: the base has no variant rule, the others only their own', () => {
  const base = read('dist/css/base.css')
  assert.deepEqual([...new Set([...base.matchAll(/@layer ([\w.]+)/g)].map((m) => m[1]))], ['ods.tokens.base'], 'a sublayer, so that a variant wins in any import order')
  const all = read('dist/css/tokens.css')
  assert.deepEqual(ruleSet(base.replaceAll('ods.tokens.base', 'ods.tokens')), ruleSet(all, (selector) => ownerOf(selector) === null))
  for (const variant of VARIANTS) {
    const css = read(`dist/css/variant-only/${variant}.css`)
    assert.ok(css.length < read(`dist/css/variants/${variant}.css`).length - 45_000, `${variant}: ${css.length} bytes`)
    assert.deepEqual(ruleSet(css), ruleSet(all, (selector) => ownerOf(selector) === variant), variant)
  }
  // The sublayer changes nothing only as long as every base rule comes before every variant rule.
  const owners = []
  postcss.parse(all).walkRules((rule) => owners.push(...rule.selectors.map(ownerOf)))
  assert.ok(owners.lastIndexOf(null) < owners.findIndex(Boolean))
})

test('the ./css export keys are exactly the pinned list', () => {
  const { exports } = JSON.parse(read('package.json'))
  assert.deepEqual(Object.fromEntries(Object.entries(exports).filter(([key]) => /^\.\/css(\/|$)/.test(key))), {
    './css': './dist/css/tokens.css',
    './css/base': './dist/css/base.css',
    './css/variants/*': './dist/css/variants/*.css',
    './css/variant-only/*': './dist/css/variant-only/*.css',
  })
})

test('core CSS is attribute-scoped, layered, carries color-scheme and one sentinel per variant', () => {
  const all = read('dist/css/tokens.css')
  assert.equal(tokenNames(all).length, 562)
  for (const css of [all, ...VARIANTS.map((v) => read(`dist/css/variants/${v}.css`))]) {
    const parsed = postcss.parse(css)
    parsed.walkRules((rule) => {
      assert.doesNotMatch(rule.selector, /\.ods-|body|\.q-/, rule.selector)
      let layered = false
      for (let node = rule.parent; node; node = node.parent) if (node.name === 'layer' && node.params === 'ods.tokens') layered = true
      assert.ok(layered, `unlayered rule ${rule.selector}`)
    })
  }
  assert.match(all, /:root\{color-scheme:light;/)
  assert.match(all, /\[data-ods-scheme=dark\]\{color-scheme:dark;/)
  for (const variant of VARIANTS) {
    assert.ok(all.includes(`[data-ods-variant=${variant}]{--_ods-variant: ${variant}}`), `sentinel ${variant}`)
    const own = read(`dist/css/variants/${variant}.css`)
    assert.ok(own.includes(`--_ods-variant: ${variant}`), `${variant} file sentinel`)
    postcss.parse(own).walkRules((rule) => {
      for (const selector of rule.selectors) assert.ok([null, variant].includes(ownerOf(selector)), `${variant} file holds ${selector}`)
    })
  }
})

const fixtures = mkdtempSync(join(tmpdir(), 'ods-extract-test-'))
after(() => rmSync(fixtures, { recursive: true, force: true }))

test('the token, sync and rename commands run from a path with a space and a #', () => {
  const link = (target, name) => { const path = join(fixtures, name); symlinkSync(fileURLToPath(new URL(target, root)), path); return path }
  const core = link('./', 'core dir #1'), repo = link('../../', 'repo dir #1')
  const run = (script, ...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' })
  assert.match(run(join(core, 'scripts/build-tokens.mjs'), '--check').stdout, /DTCG leaves checked/)
  assert.match(run(join(core, 'scripts/extract-012.mjs'), '--diff', ...RELEASE).stdout, /^0 differences/m)
  assert.match(run(join(repo, 'scripts/rename-prefix.mjs'), '--check').stdout, /occurrence\(s\) left/)
})

test('the rename check keeps the complete legacy storage key only', () => {
  const keep = () => false, legacy = 'bastvi.quasar-design-system.theme'
  for (const kept of [`'${legacy}'`, `"${legacy}"`, `\`${legacy}\``, `key ${legacy}\n`, legacy]) assert.equal(renameText(kept, { keep }), kept)
  for (const key of [`${legacy}.preview`, `x.${legacy}`, `${legacy}-old`, `preview:${legacy}`, `${legacy}/dark`]) {
    assert.notEqual(renameText(`'${key}'`, { keep }), `'${key}'`, key)
  }
})

test('the scripts can be imported from stdin, where argv[1] is not a file', () => {
  for (const script of ['scripts/build-tokens.mjs', 'scripts/extract-012.mjs', 'scripts/check-quasar-parity.mjs', '../../scripts/rename-prefix.mjs']) {
    const input = `import ${JSON.stringify(new URL(script, root).href)}`
    const run = spawnSync(process.execPath, ['--input-type=module', '-'], { cwd: fixtures, input, encoding: 'utf8' })
    assert.equal(run.status, 0, `${script}: ${run.stderr}`)
  }
})

test('the frozen list must equal the CSS a reference build publishes, so it cannot shrink with the core variants', () => {
  const { files } = JSON.parse(read('scripts/frozen-quasar-artifacts.json'))
  assert.deepEqual(publishedArtifacts(fileURLToPath(new URL('../quasar/', root))), files.toSorted())
  const pkg = join(fixtures, 'reference')
  for (const file of files.filter((f) => !f.startsWith('extensions/'))) {
    mkdirSync(join(pkg, 'dist/css', file, '..'), { recursive: true })
    writeFileSync(join(pkg, 'dist/css', file), '')
  }
  mkdirSync(join(pkg, 'src/css/extensions'), { recursive: true })
  for (const file of ['qwindow.scss', 'qwindow.layered.scss', '_qwindow-styles.scss']) writeFileSync(join(pkg, 'src/css/extensions', file), '')
  assert.deepEqual(inventoryErrors(files, publishedArtifacts(pkg)), [])
  const errors = inventoryErrors(files.filter((f) => !f.includes('glass')), publishedArtifacts(pkg))
  assert.deepEqual(errors, ['published by the reference build but missing from the frozen list: layered/variants/glass.css, variants/glass.css'])
  assert.match(inventoryErrors([...files, 'index.css'], publishedArtifacts(pkg))[0], /duplicated in the frozen list: index\.css/)
})
const gitShow = (spec) => execFileSync('git', ['show', spec], { cwd: fileURLToPath(new URL('../../', root)), encoding: 'utf8' })
const upstream = (path) => gitShow(`89da8b0:packages/quasar/src/tokens/${path}`)
const { tokenReference } = JSON.parse(read('scripts/frozen-quasar-artifacts.json'))
const RELEASE = ['--ref', tokenReference, '--src', 'src/tokens', '--rename']
function extractWith(path, edit) {
  const file = join(fixtures, path.replaceAll('/', '-'))
  writeFileSync(file, edit(renameText(gitShow(`${tokenReference}:src/tokens/${path}`))))
  return spawnSync('node', ['scripts/extract-012.mjs', '--diff', ...RELEASE, '--overlay', `${path}=${file}`], { cwd: fileURLToPath(root), encoding: 'utf8' })
}

test('an overlay applies on top of the current JSON and reports only its own changes', () => {
  const run = extractWith('variants/_one.scss', (s) => s.replace('radius-lg: 24px', 'radius-lg: 25px'))
  assert.equal(run.status, 1, run.stderr)
  assert.match(run.stdout, /^changed variants\/one\.one\.values\.radius-lg$/m)
  assert.match(run.stdout, /^1 differences .*\(1 leaves, 0 shapes, 0 Sass modules\)$/m)
})

test('the declared differences with the release hide no other change of the same modules', () => {
  const same = extractWith('variants/_index.scss', (s) => s)
  assert.match(same.stdout, /^0 differences/m, same.stderr)
  const run = extractWith('variants/_index.scss', (s) => s.replace(' scrim,', ' scrim, probe,'))
  assert.equal(run.status, 1, run.stderr)
  assert.match(run.stdout, /^changed registry\.registry\.scheme-params$/m)
  assert.match(run.stdout, /\(1 leaves, 0 shapes, 0 Sass modules\)$/m)
  // The redesigned module is compared when it is named.
  const zen = extractWith('variants/_zen.scss', (s) => s)
  assert.notEqual(zen.status, 0)
})

test('a map that stops being a literal leaf fails instead of leaving generated Sass stale', () => {
  const run = extractWith('variants/_one.scss', (s) => s.replace('$values: (', '$_radius: 14px;\n$values: (').replace('radius-control: 14px', 'radius-control: $_radius'))
  assert.notEqual(run.status, 0)
  assert.match(run.stderr, /reads gen\.\$values, which tokens\/variants\/one\.tokens\.json does not define/)
})

test('generated Sass without a JSON source is an error', () => {
  const generated = generateSass(readTokens())
  delete generated['scss/tokens/generated/variants/_one.scss']
  assert.throws(() => checkOrphans(generated), /generated Sass without a JSON source.*variants\/_one\.scss/)
})

test('lossy map shapes fail extraction', () => {
  for (const map of ['(2: red, 1: blue)', '(1: red, "1": blue)']) {
    const run = extractWith('variants/_one.scss', (s) => `${s}\n$lossy: ${map};\n`)
    assert.notEqual(run.status, 0, map)
    assert.match(run.stderr, /lossy extraction[\s\S]*one\.\$lossy does not round-trip/, map)
  }
})

test('!default followed by a comment is still a default', () => {
  assert.equal(declarations('$a: 1 !default /* note */;\n$b: 2 !default // note\n;\n$c: 3;\n').map((d) => d.isDefault).join(), 'true,true,false')
})

test('an overlay must name a token module, and --diff never combines with --rewrite', () => {
  const unknown = spawnSync('node', ['scripts/extract-012.mjs', '--diff', '--overlay', `_new.scss=${fileURLToPath(import.meta.url)}`], { cwd: fileURLToPath(root), encoding: 'utf8' })
  assert.notEqual(unknown.status, 0)
  assert.match(unknown.stderr, /--overlay _new\.scss: not a token module/)
  const rewrite = spawnSync('node', ['scripts/extract-012.mjs', '--diff', '--rewrite'], { cwd: fileURLToPath(root), encoding: 'utf8' })
  assert.notEqual(rewrite.status, 0)
  assert.match(rewrite.stderr, /--diff never writes/)
})

test('a function-only upstream edit shows as a Sass difference', () => {
  const run = extractWith('_shadows.scss', (s) => s.replace('xs: 0 (1px * $direction) 2px 0', 'xs: 0 (1px * $direction) 3px 0'))
  assert.equal(run.status, 1, run.stderr)
  assert.match(run.stdout, /^sass differs scss\/tokens\/_shadows\.scss$/m)
})

test('a function edit in a module Git sees as delete/add shows as a Sass difference', () => {
  const run = extractWith('_default.scss', (s) => s.replace('bg-overlay: rgba(0, 0, 0, 0.5)', 'bg-overlay: rgba(0, 0, 0, 0.6)'))
  assert.equal(run.status, 1, run.stderr)
  assert.match(run.stdout, /^sass differs scss\/tokens\/_default\.scss$/m)
  assert.match(run.stdout, /\(0 leaves, 0 shapes, 1 Sass modules\)$/m)
})

test('key order and key quoting changes show in --diff', () => {
  const order = extractWith('variants/_one.scss', (s) => s.replace('radius-control: 14px, radius-lg: 24px', 'radius-lg: 24px, radius-control: 14px'))
  assert.equal(order.status, 1, order.stderr)
  assert.match(order.stdout, /^reordered or re-keyed variants\/one\.one\.values$/m)
  const quoted = extractWith('variants/_one.scss', (s) => s.replace('\n  light: (', "\n  'light': ("))
  assert.equal(quoted.status, 1, quoted.stderr)
  assert.match(quoted.stdout, /^reordered or re-keyed variants\/one\.one\.values$/m)
})

test('a quoted interpolation in a would-be leaf fails extraction, naming the declaration', () => {
  const run = extractWith('_default.scss', (s) => s.replace('$font: (', "$display-family: 'Segoe UI' !default;\n$font: (").replace('display: null,', "display: '#{$display-family}',"))
  assert.notEqual(run.status, 0)
  assert.match(run.stderr, /_default\.scss: \$font uses #\{\.\.\.\} inside a string/)
  assert.throws(() => leaves("$a: 'x';\n$b: (k: \"#{1 + 1}\");\n", 'probe'), /probe: \$b uses #\{/)
  assert.deepEqual(leaves('$c: "#{$a}" + $b;\n').map((d) => d.name), [])
})

test('indented top-level declarations are scanned, declarations inside blocks are not', () => {
  assert.deepEqual(declarations('  $a: 1;\n@if true {\n$b: 2;\n  $c: (x: 1);\n}\n$d: (\n  $e: 1\n);\n').map((d) => d.name), ['a', 'd'])
  const run = extractWith('variants/_one.scss', (s) => s.replace('$values: (', '  $values: (').replace('radius-lg: 24px', 'radius-lg: 25px'))
  assert.equal(run.status, 1, run.stderr)
  assert.match(run.stdout, /^changed variants\/one\.one\.values\.radius-lg$/m)
  assert.match(run.stdout, /\(1 leaves, 0 shapes, 0 Sass modules\)$/m)
})

test('an @use inside a comment is not taken as the last import', () => {
  const run = extractWith('variants/_one.scss', (s) => `${s}\n/* Example:\n@use '@osmova/design-system/scss' as ods;\n*/\n`)
  assert.equal(run.status, 0, run.stderr)
  assert.match(run.stdout, /^0 differences /m)
})

test('a value flag without a value fails', () => {
  for (const args of [['--overlay'], ['--ref'], ['--overlay', '--diff']]) {
    const run = spawnSync('node', ['scripts/extract-012.mjs', '--diff', ...args], { cwd: fileURLToPath(root), encoding: 'utf8' })
    assert.notEqual(run.status, 0, args.join(' '))
    assert.match(run.stderr, /needs a value/, args.join(' '))
  }
})

test('a call to an indented own function is derivation, not a literal', () => {
  assert.deepEqual(leaves('  @function f() { @return $x; }\n$a: f();\n$b: (k: f());\n$c: 1;\n').map((d) => d.name), ['c'])
  const run = extractWith('_default.scss', (s) => s.replace('$font: (', "$display-family: 'Segoe UI' !default;\n  @function display-family() { @return $display-family; }\n$font: (").replace('  display: null,', '  display: display-family(),'))
  assert.notEqual(run.status, 0)
  assert.match(run.stderr, /_default\.scss reads gen\.\$font, which tokens\/base\.tokens\.json does not define/)
})

test('own function names match across _ and -, as Sass treats them', () => {
  const source = '  @function role_color() { @return red; }\n  @function tone-mix() { @return 1; }\n$a: role-color();\n$b: role_color();\n$c: tone_mix();\n$d: 1;\n'
  assert.deepEqual(leaves(source).map((d) => d.name), ['d'])
})

test('a setting declared before the @use rules is extracted and rewritten after a generated import', () => {
  const run = extractWith('_shadows.scss', (s) => `$shadow-default-scheme: light !default;\n${s.replace('@function ods-shadow($step, $scheme: light,', '@function ods-shadow($step, $scheme: $shadow-default-scheme,')}`)
  assert.equal(run.status, 1, run.stderr)
  assert.match(run.stdout, /^added base\.shadows\.shadow-default-scheme$/m)
  assert.match(run.stdout, /\(1 leaves, 0 shapes, 1 Sass modules\)$/m)
  const rewritten = rewriteSource('_probe.scss', "$scheme: light !default;\n@use 'sass:map';\n$m: (a: $scheme);\n")
  assert.equal(rewritten, "@use 'generated/probe' as gen;\n$scheme: gen.$scheme !default;\n@use 'sass:map';\n$m: (a: $scheme);\n")
  const dir = join(fixtures, 'early')
  mkdirSync(join(dir, 'generated'), { recursive: true })
  writeFileSync(join(dir, 'generated/_probe.scss'), '$scheme: light;\n')
  writeFileSync(join(dir, '_probe.scss'), rewritten)
  assert.equal(sass.compileString("@use 'sass:map'; @use 'probe' with ($scheme: dark); a { b: map.get(probe.$m, a); }", { loadPaths: [dir], style: 'compressed' }).css, 'a{b:dark}')
})

test('an overlay compiles its dependencies from the release named by --ref', () => {
  const repo = fileURLToPath(new URL('../../', root))
  const env = { ...process.env, GIT_OBJECT_DIRECTORY: join(fixtures, 'objects'), GIT_ALTERNATE_OBJECT_DIRECTORIES: execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: repo, encoding: 'utf8' }).trim() + '/objects' }
  const git = (args, input) => execFileSync('git', args, { cwd: repo, env, input, encoding: 'utf8' }).trim()
  const blob = (text) => git(['hash-object', '-w', '--stdin'], text)
  const tree = (base, swap) => git(['mktree'], git(['ls-tree', base]).split('\n').map((line) => { const name = line.split('\t')[1]; return name in swap ? line.replace(/ (blob|tree) \w+\t/, ` $1 ${swap[name]}\t`) : line }).join('\n') + '\n')
  const wrap = (name, id) => git(['mktree'], `040000 tree ${id}\t${name}\n`)
  mkdirSync(join(fixtures, 'objects'), { recursive: true })
  const base = '89da8b0:packages/quasar/src/tokens'
  const one = upstream('variants/_one.scss').replace('// One:', "@use '../shadows';\n// One:").replace('radius-lg: 24px', 'radius-lg: shadows.$pill-radius')
  const tokens = tree(base, { '_shadows.scss': blob(upstream('_shadows.scss').replace("@use 'sass:map';\n", "@use 'sass:map';\n$pill-radius: 24px !default;\n")), variants: tree(`${base}/variants`, { '_one.scss': blob(one) }) })
  const release = wrap('src', wrap('tokens', tokens))
  writeFileSync(join(fixtures, 'one-r2.scss'), one)
  const overlay = (...args) => spawnSync('node', ['scripts/extract-012.mjs', '--diff', ...args, '--overlay', `variants/_one.scss=${join(fixtures, 'one-r2.scss')}`], { cwd: fileURLToPath(root), env, encoding: 'utf8' })
  assert.match(overlay().stderr, /Undefined variable/)
  const run = overlay('--ref', release, '--src', 'src/tokens')
  assert.notEqual(run.status, 0)
  assert.doesNotMatch(run.stderr, /Undefined variable/)
  assert.match(run.stderr, /variants\/_one\.scss reads gen\.\$values, which tokens\/variants\/one\.tokens\.json does not define/)
})

test('whitespace inside a quoted string of a function body is a Sass difference', () => {
  const run = extractWith('_default.scss', (s) => s.replace("rgb)}, #{color.channel($value, 'green'", "rgb)},  #{color.channel($value, 'green'"))
  assert.equal(run.status, 1, run.stderr)
  assert.match(run.stdout, /^sass differs scss\/tokens\/_default\.scss$/m)
  assert.equal(squash("a  :  'x  y' // c\n/* d */ b"), "a : 'x  y' b")
  assert.equal(squash("'#{f($v,  'r')}  ,'"), "'#{f($v, 'r')}  ,'")
})

test('declaration scanning ignores comments and string contents', () => {
  const [probe, next] = declarations('$probe: 1 !default /* keep; valid Sass */;\n$next: 2;\n')
  assert.deepEqual([probe.name, probe.isDefault, next.name], ['probe', true, 'next'])
  assert.deepEqual(leaves('$brand: "my.brand(x)";\n$ref: "$not-a-var";\n').map((d) => d.name), ['brand', 'ref'])
  assert.doesNotMatch(mask('// gen.$reference-only\n/* gen.$x */ $a: 1;\n'), /gen\./)
})

test('a zen palette is values only: its name in the lists, and colours that rebind on its own attribute', () => {
  const { palettes } = readTokens()['variants/zen'].zen
  assert.deepEqual(Object.entries(palettes).map(([key, node]) => JSON.parse(node.$extensions?.ods?.key ?? JSON.stringify(key))), [...ZEN_PALETTES])
  const tokens = "@use 'scss/entries/tokens';"
  const trial = (light, dark) => compile(`@use 'sass:map';
    @use 'scss/tokens/generated/variants/zen' as gen;
    @use 'scss/tokens/variants/zen' with ($palettes: map.merge(gen.$palettes, ('trial': (
      light: map.merge(map.get(gen.$palettes, 'calm', light), ${light}), dark: map.merge(map.get(gen.$palettes, 'calm', dark), ${dark})))));
    ${tokens}`)
  const css = postcss.parse(trial('(primary: #2f6b4f, surface-0: #f4f8f2)', '(primary: #9fd3b6, surface-0: #20251f)'))
  const own = {}
  css.walkRules(/data-ods-zen-palette/, (rule) => {
    assert.match(rule.selector, /data-ods-variant=["']?zen["']?\]|ods-variant-zen/)
    if (rule.parent.name !== 'media') own[/dark/.test(rule.selector) ? 'dark' : 'light'] = Object.fromEntries(rule.nodes.filter((n) => n.prop).map((n) => [n.prop, n.value]))
  })
  assert.equal(own.light['--ods-surface-0'], '#f4f8f2')
  assert.equal(own.dark['--ods-surface-0'], '#20251f')
  assert.equal(own.light['--ods-color-primary'], '#2f6b4f')
  for (const name of Object.values(own).flatMap(Object.keys)) assert.doesNotMatch(name, /radius|size|space|font|motion|spring|height|padding|width/, name)
  // The rest of the stylesheet does not move, and the shipped one carries no palette rule while there is one palette.
  css.walkRules(/data-ods-zen-palette/, (rule) => { rule.remove() })
  css.walkAtRules('media', (rule) => { if (rule.nodes.length === 0) rule.remove() })
  const shipped = postcss.parse(read('dist/css/tokens.css'))
  assert.doesNotMatch(shipped.toString(), /data-ods-zen-palette/)
  assert.equal(squash(css.toString()), squash(shipped.toString()))
})

test('the three kind colours exist in light and dark, and their ink reads at 4.5:1 on their soft fill', () => {
  const light = (hex) => { const [r, g, b] = hex.match(/[0-9a-f]{2}/gi).map((h) => { const s = parseInt(h, 16) / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  const values = {}
  postcss.parse(read('dist/css/tokens.css')).walkDecls(/^--ods-kind-/, (d) => { (values[d.prop] ??= []).push(d.value) })
  assert.deepEqual(Object.keys(values).sort(), ['blue', 'lilac', 'rose'].flatMap((k) => [`--ods-kind-${k}-ink`, `--ods-kind-${k}-soft`]))
  for (const kind of ['blue', 'lilac', 'rose']) {
    const [ink, soft] = ['ink', 'soft'].map((part) => values[`--ods-kind-${kind}-${part}`])
    assert.equal(ink.length, 2, `${kind}: light, then dark`)
    assert.equal(soft.length, 2)
    for (const i of [0, 1]) {
      const [low, high] = [light(ink[i]), light(soft[i])].sort((a, b) => a - b)
      assert.ok((high + 0.05) / (low + 0.05) >= 4.5, `${kind} ${i ? 'dark' : 'light'}: ${ink[i]} on ${soft[i]}`)
    }
  }
})

test('the Quasar parity gate forgives the declared differences and nothing else', () => {
  const allow = { redesigned: 'zen', newTokens: ['--ods-kind-'] }
  const old = ':root{--ods-a:1;}.ods-variant-zen .q-btn{color:red;}@media print{.ods-variant-zen .q-btn{color:red;}}.q-btn{color:blue;}'
  const next = ':root{--ods-a:1;--ods-kind-rose-ink:#123;}.ods-variant-zen .q-btn{color:green;}.q-btn{color:blue;}'
  const same = (a, b, file) => comparable(a, file, allow) === comparable(b, file, allow)
  assert.ok(same(old, next, 'variants/zen.css') && same(old, next, 'extensions/qwindow.css'))
  assert.ok(!same(old, next, 'variants/ink.css'), 'zen rules are compared in the other files')
  assert.ok(!same(old, next.replace('blue', 'navy'), 'variants/zen.css'), 'an unscoped rule is compared')
  assert.ok(!same(old, next.replace('--ods-a:1', '--ods-a:2'), 'variants/zen.css'), 'any other token is compared')
  assert.ok(!same(old, next.replace('.ods-variant-zen .q-btn', '.ods-variant-zen .q-btn,.q-tab'), 'variants/zen.css'), 'a shared selector list is compared')
})
