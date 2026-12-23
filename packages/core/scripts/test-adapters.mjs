// Node checks of the Tailwind, daisyUI and Nuxt UI themes: freshness, names, compilation, collisions.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { compile } from '@tailwindcss/node'
import { parse, walk } from 'css-tree'
import postcss from 'postcss'
import { PALETTE_ATTRS, PINNED_CASES, paletteCases, scanPalettes } from '../../../apps/sandbox-daisyui/tests/cases.mjs'
import { CDN_FONTS, DAISYUI, NUXT_UI, NUXT_UI_EDGES, NUXT_UI_FOCUS, NUXT_UI_FORCED, NUXT_UI_MUTED, NUXT_UI_SCOPE, SHADCN_ERROR, TAILWIND_DEFAULTS, generate, isEntry, tailwindEntries, tokenSets } from './build-adapters.mjs'
import { VARIANTS, compileTokens } from './build-tokens.mjs'

const root = new URL('../', import.meta.url)
const base = fileURLToPath(root)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const pkg = JSON.parse(read('package.json'))
const tokenCss = compileTokens()
const sets = tokenSets(tokenCss)
const names = sets.universal
const FILES = ['tailwind/theme.css', 'tailwind/dark.css', 'daisyui/theme.css', 'daisyui/cdn.css', 'nuxt-ui/theme.css']

async function build(css, candidates) {
  const compiler = await compile(css, { base, onDependency: () => {} })
  return compiler.build(candidates)
}
const minify = (css) => css.replace(/\s+/g, ' ').replace(/\s*([{}:;,])\s*/g, '$1').replaceAll(';}', '}')

test('generated adapter themes are fresh', () => {
  for (const [path, content] of Object.entries(generate(names, sets.shadcn))) assert.equal(read(path), content, path)
})

test('every ODS name the adapter files read is a public manifest name declared in all 8 variants', () => {
  assert.ok(names.length > 400 && names.length < sets.manifest.length, `${names.length} of ${sets.manifest.length}`)
  for (const path of FILES) {
    const used = [...read(path).matchAll(/var\((--_?ods-[\w-]+)\)/g)].map((m) => m[1])
    assert.ok(path === 'tailwind/dark.css' || used.length > 0, path)
    const override = /^(daisyui|nuxt-ui)\//.test(path) ? read(path).slice(read(path).indexOf(SHADCN_ERROR.selector)) : ''
    for (const name of used) {
      const token = name.slice('--ods-'.length)
      if (token === SHADCN_ERROR.declaration[1]) assert.ok(sets.shadcn.includes(token) && override.includes(name), `${path}: ${name} only inside the shadcn error override`)
      else assert.ok(names.includes(token), `${path}: ${name}`)
    }
    assert.doesNotMatch(read(path), /--_ods-/, path)
  }
})

test('a table name missing from the manifest or from one variant, or a rule matching nothing, fails generation', () => {
  const shadcnOnly = sets.manifest.filter((n) => !names.includes(n))
  assert.ok(shadcnOnly.includes('color-accent-hover-rgb') && shadcnOnly.includes('shadcn-destructive'))
  assert.ok(!tailwindEntries(names).some(([, n]) => shadcnOnly.includes(n)))
  assert.throws(() => generate(names.filter((n) => n !== 'control-size-md'), sets.shadcn), /control-size-md/)
  assert.throws(() => generate(names.filter((n) => n !== 'fg-negative'), sets.shadcn), /fg-negative/)
  assert.throws(() => generate(names.filter((n) => n !== 'radius-control'), sets.shadcn), /radius-control/)
  assert.throws(() => generate(names.filter((n) => !n.startsWith('radius-')), sets.shadcn), /radius rule .* matches no token/)
  assert.throws(() => generate(names, sets.shadcn.filter((n) => n !== 'shadcn-destructive')), /shadcn error override .*shadcn-destructive/)
})

test('the Tailwind table maps the documented examples and skips channel and mix tokens', () => {
  const entries = Object.fromEntries(tailwindEntries(names))
  assert.equal(entries['--color-ods-primary'], 'color-primary')
  assert.equal(entries['--radius-ods-field'], 'radius-field')
  assert.equal(entries['--spacing-ods-control-md'], 'control-size-md')
  assert.equal(entries['--spacing-ods-sm'], 'space-sm')
  assert.equal(entries['--text-ods-body'], 'font-size-body')
  assert.equal(entries['--shadow-ods-md'], 'shadow-md')
  assert.ok(!Object.values(entries).some((n) => /-rgb$|-mix$/.test(n)))
})

test('the pinned Tailwind and daisyUI versions are the installed ones, and the daisyUI peer admits only the tested minor', () => {
  assert.equal(JSON.parse(read('node_modules/tailwindcss/package.json')).version, pkg.devDependencies.tailwindcss)
  assert.equal(JSON.parse(read('node_modules/@tailwindcss/node/package.json')).version, pkg.devDependencies.tailwindcss)
  assert.equal(JSON.parse(read('node_modules/daisyui/package.json')).version, pkg.devDependencies.daisyui)
  assert.equal(pkg.peerDependencies.daisyui, `~${pkg.devDependencies.daisyui}`)
  assert.equal(pkg.peerDependencies.tailwindcss, '^4')
  assert.ok(pkg.peerDependenciesMeta.daisyui.optional && pkg.peerDependenciesMeta.tailwindcss.optional)
})

test('every theme name compiles through Tailwind to its ODS variable', async () => {
  const entries = tailwindEntries(names)
  const prefix = { color: 'bg', radius: 'rounded', spacing: 'h', text: 'text', shadow: 'shadow' }
  const candidates = entries.map(([theme]) => {
    const [, namespace, key] = theme.match(/^--(color|radius|spacing|text|shadow)-(ods-.+)$/)
    return `${prefix[namespace]}-${key}`
  })
  const css = minify(await build('@import "tailwindcss"; @import "./tailwind/theme.css";', candidates))
  entries.forEach(([, name], i) => {
    const selector = `.${candidates[i]}{`
    const rule = css.slice(css.indexOf(selector), css.indexOf('}', css.indexOf(selector)))
    assert.ok(css.includes(selector), `${candidates[i]} not generated`)
    assert.match(rule, new RegExp(`var\\(--ods-${name}\\)`), candidates[i])
  })
  assert.match(css, /html,:host\{[^}]*font-family:var\(--ods-font-family,/)
  assert.match(css, /code,kbd,samp,pre\{font-family:var\(--ods-font-family-mono,/)
})

test('the font-mono utility reads the ODS mono family, and the preflight defaults stay on ODS', async () => {
  const css = minify(await build('@import "tailwindcss"; @import "./tailwind/theme.css";', ['font-mono']))
  assert.match(css, /\.font-mono\{font-family:var\(--ods-font-family-mono\)\}/)
  assert.match(css, /code,kbd,samp,pre\{font-family:var\(--ods-font-family-mono,/)
})

test('custom variants scope to the <html> attributes, and dark.css rebinds dark: away from the media query', async () => {
  const candidates = [...VARIANTS.map((v) => `ods-${v}:order-1`), 'ods-dark:order-2', 'ods-light:order-3', 'dark:order-4']
  const themed = minify(await build('@import "tailwindcss"; @import "./tailwind/theme.css"; @import "./tailwind/dark.css";', candidates))
  for (const v of VARIANTS) assert.ok(themed.includes(`.ods-${v}\\:order-1:where([data-ods-variant=${v}],[data-ods-variant=${v}] *){order:1}`), v)
  assert.ok(themed.includes('.ods-dark\\:order-2:where([data-ods-scheme=dark],[data-ods-scheme=dark] *){order:2}'))
  assert.ok(themed.includes('.ods-light\\:order-3:where(:root:not([data-ods-scheme=dark]),:root:not([data-ods-scheme=dark]) *){order:3}'))
  assert.ok(themed.includes('.dark\\:order-4:where([data-ods-scheme=dark],[data-ods-scheme=dark] *){order:4}'))
  assert.doesNotMatch(themed, /prefers-color-scheme/)
  const plain = minify(await build('@import "tailwindcss"; @import "./tailwind/theme.css";', ['dark:order-4']))
  assert.match(plain, /@media \(prefers-color-scheme:dark\)\{\.dark\\:order-4\{order:4\}\}/)
})

test('no ODS theme name or variant collides with Tailwind defaults or daisyUI', async () => {
  const ours = tailwindEntries(names).map(([theme]) => theme)
  const daisyVariables = (await import('daisyui/functions/variables')).default
  const daisyThemes = (await import('daisyui/theme/object')).default
  const ns = { colors: 'color', borderRadius: 'radius' }
  const daisyNames = new Set([
    ...Object.entries(daisyVariables).flatMap(([group, map]) => Object.keys(map).map((key) => `--${ns[group]}-${key}`)),
    ...Object.values(daisyThemes).flatMap((theme) => Object.keys(theme).filter((k) => k.startsWith('--'))),
    ...[...read('node_modules/daisyui/themes.css').matchAll(/(--[\w-]+):/g)].map((m) => m[1]),
  ])
  const tailwindNames = new Set([...read('node_modules/tailwindcss/theme.css').matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]))
  assert.ok(tailwindNames.size > 300 && daisyNames.size > 25)
  for (const name of ours) {
    assert.ok(!tailwindNames.has(name), `${name} is a Tailwind default`)
    assert.ok(!daisyNames.has(name), `${name} is a daisyUI name`)
  }
  assert.deepEqual(Object.keys(TAILWIND_DEFAULTS).filter((n) => !tailwindNames.has(n)), [], 'rebound defaults must be Tailwind names')
  const daisyCss = read('node_modules/daisyui/daisyui.css')
  assert.doesNotMatch(daisyCss, /\.ods[-\w]/, 'daisyUI ships a class starting with ods')
  const candidates = [...VARIANTS.map((v) => `ods-${v}:order-1`), 'ods-dark:order-1', 'ods-light:order-1']
  const without = await build('@import "tailwindcss"; @plugin "daisyui" { themes: false; }', candidates)
  for (const c of candidates) assert.ok(!without.includes(c.replace(':', '\\:')), `${c} exists without the ODS theme`)
})

test('the daisyUI plugin path emits only the ods theme, in the base layer before daisyUI base rules', async () => {
  const css = await build('@import "tailwindcss"; @plugin "daisyui" { themes: false; } @import "./daisyui/theme.css";', ['btn', 'btn-primary', 'card'])
  const tree = postcss.parse(css)
  const themes = []
  tree.walkRules((rule) => {
    if (rule.some((d) => d.prop === '--color-primary')) themes.push(rule)
  })
  assert.equal(themes.length, 1, 'one rule declares --color-primary')
  const [theme] = themes
  assert.equal(theme.selector.replace(/\s+/g, ''), ':where(:root),[data-theme=ods]')
  assert.equal(theme.parent.type === 'atrule' && `${theme.parent.name} ${theme.parent.params}`, 'layer base')
  assert.ok(!theme.some((d) => d.prop === 'color-scheme'), 'ODS owns color-scheme')
  for (const [name] of DAISYUI) assert.ok(theme.some((d) => d.prop === name), name)
  let after = false, daisyBase = false
  theme.parent.each((node) => {
    if (node === theme) after = true
    else if (after && node.type === 'rule' && /\[data-theme\]/.test(node.selector)) daisyBase = true
  })
  assert.ok(daisyBase, 'daisyUI base rules follow the authored ods theme')
  assert.doesNotMatch(css, /\[data-theme=(light|dark)\]/)
  assert.doesNotMatch(css, /theme-controller\[value=ods\]/)
})

test('the CDN bridge is unlayered and outweighs every bundled theme selector except the unsupported theme controller', () => {
  const tree = postcss.parse(read('daisyui/cdn.css'))
  tree.walkAtRules((at) => assert.fail(`unexpected @${at.name}`))
  const selectors = []
  tree.walkRules((rule) => selectors.push(rule.selector))
  assert.deepEqual(selectors, [':root[data-ods-variant]', ':root[data-ods-variant][data-ods-scheme=dark]', `:root${SHADCN_ERROR.selector}`])
  for (const file of ['daisyui.css', 'themes.css']) {
    const css = read(`node_modules/daisyui/${file}`)
    assert.doesNotMatch(css, /prefers-color-scheme/, file)
    let count = 0
    postcss.parse(css).walkRules((rule) => {
      if (!rule.some((d) => d.prop === '--color-primary')) return
      for (const selector of rule.selectors.filter((s) => !s.includes('theme-controller'))) {
        count++
        assert.match(selector, /^(:root|\[data-theme="?[\w-]+"?\])$/, `${file}: ${selector} weighs more than (0,1,0)`)
      }
    })
    assert.ok(count > 1, file)
  }
})

test('the CDN bridge binds every font variable the precompiled daisyUI CSS reads to an ODS font token', () => {
  const fonts = new Set()
  postcss.parse(read('node_modules/daisyui/daisyui.css')).walkDecls('font-family', (d) => {
    for (const m of d.value.matchAll(/var\((--[\w-]+)/g)) fonts.add(m[1])
  })
  assert.deepEqual([...fonts].sort(), Object.keys(CDN_FONTS).sort())
  const cdn = read('daisyui/cdn.css')
  for (const [name, token] of Object.entries(CDN_FONTS)) assert.ok(cdn.includes(`${name}: var(--ods-${token});`), name)
})

test('check:adapters compares when started through a symlinked path or a path with a space', () => {
  const work = mkdtempSync(join(tmpdir(), 'ods adapters '))
  try {
    for (const dir of ['linked', 'with space']) symlinkSync(base, join(work, dir))
    const out = execFileSync(process.execPath, [join(work, 'with space', 'scripts/build-adapters.mjs'), '--check'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    assert.match(out, /adapter themes fresh/)
    for (const dir of ['linked', 'with space']) assert.equal(isEntry(join(work, dir, 'scripts/build-adapters.mjs'), new URL('build-adapters.mjs', import.meta.url).href), true, dir)
    assert.equal(isEntry(undefined), false)
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
})

test('a clean checkout builds what the sandbox imports, and the root build runs the adapter gates', () => {
  const sandbox = JSON.parse(read('../../apps/sandbox-daisyui/package.json')).scripts
  for (const name of ['build', 'dev']) assert.match(sandbox[name], /^pnpm -C \.\.\/\.\.\/packages\/core build:tokens && vite\b/, name)
  assert.match(sandbox.test, /^pnpm build && playwright test$/)
  const root = JSON.parse(read('../../package.json')).scripts.build.split(' && ')
  const at = (step) => root.indexOf(step)
  assert.ok(at('pnpm -C packages/core check:tokens') === 0, 'freshness before any write')
  assert.ok(at('pnpm -C packages/core build:tokens') > 0)
  assert.ok(at('pnpm -C packages/core verify:adapters') > at('pnpm -C packages/core build:tokens'))
  assert.equal(pkg.scripts['verify:adapters'], 'node scripts/build-adapters.mjs --check && node --test scripts/test-adapters.mjs')
})

test('the browser gate cases match the palette attributes the compiled token CSS declares, quoted or not', () => {
  const parsed = (css) => {
    const values = Object.fromEntries(PALETTE_ATTRS.map((a) => [a, new Set()]))
    walk(parse(css), { visit: 'AttributeSelector', enter: (node) => node.value && values[node.name.name]?.add(node.value.value ?? node.value.name) })
    return Object.fromEntries(PALETTE_ATTRS.map((a) => [a, [...values[a]].sort()]))
  }
  const expected = (css) => {
    const { 'data-ods-ink': ink, 'data-ods-shadcn-base-color': bases, 'data-ods-shadcn-accent': accents } = parsed(css)
    const shadcn = [null, ...bases].flatMap((b) => [null, ...accents].map((a) => ['shadcn', b, a].filter(Boolean).join('/')))
    return [...VARIANTS, ...ink.map((v) => `ink/${v}`), ...shadcn.filter((l) => l !== 'shadcn')].sort()
  }
  const quoted = `${tokenCss}\n[data-ods-shadcn-accent="ruby"]{--x:0}[ data-ods-ink = 'sepia' ]{--x:0}`
  for (const css of [tokenCss, quoted]) assert.deepEqual(paletteCases(scanPalettes(css)).map((c) => c.label).sort(), expected(css))
  assert.ok(expected(quoted).includes('shadcn/zinc/ruby') && expected(quoted).includes('ink/sepia'))
  assert.deepEqual(expected(tokenCss), [...PINNED_CASES].sort(), 'derived cases differ from the pinned list')
})

test('the Nuxt UI bridge sets every --ui-* of the table once, in @layer theme, on a selector heavier than :root and .dark', () => {
  const tree = postcss.parse(read('nuxt-ui/theme.css'))
  const rules = []
  tree.walkRules((rule) => rules.push(rule))
  assert.deepEqual(rules.map((r) => r.selector), [NUXT_UI_SCOPE, `html${SHADCN_ERROR.selector}`, NUXT_UI_MUTED.selector, ...NUXT_UI_EDGES.map((r) => r.selector), ...NUXT_UI_FOCUS.map((r) => r.selector), ...NUXT_UI_FORCED.map((r) => r.selector)])
  for (const rule of rules.slice(0, 3 + NUXT_UI_EDGES.length)) assert.equal(`${rule.parent.name} ${rule.parent.params}`, 'layer theme')
  for (const rule of rules.slice(-NUXT_UI_FORCED.length)) {
    assert.equal(rule.parent.params, '(forced-colors: active)')
    assert.equal(`${rule.parent.parent.name} ${rule.parent.parent.params}`, 'layer utilities')
    assert.ok(rule.selector.endsWith(':not(:focus-visible, :has(:focus-visible))'), 'the focus outline is never replaced')
  }
  const [bridge, error, muted] = rules
  assert.deepEqual(bridge.nodes.map((d) => d.prop), NUXT_UI.map(([name]) => name))
  assert.deepEqual(error.nodes.map((d) => `${d.prop}: ${d.value}`), ['--ui-error: var(--ods-shadcn-destructive)'])
  assert.equal(bridge.nodes.find((d) => d.prop === '--ui-radius').value, 'calc(var(--ods-radius-control) / 1.5)')
  assert.deepEqual(muted.nodes.map((d) => `${d.prop}: ${d.value}`), ['--ui-text-muted: color-mix(in srgb, var(--ods-text), var(--ods-text-muted))'])
})

test('the Nuxt UI bridge strengthens control edges and the off switch in zen only, on the control itself', () => {
  assert.ok(NUXT_UI_EDGES.length > 0)
  for (const { selector, declarations } of NUXT_UI_EDGES) {
    assert.match(selector, /^html\[data-ods-variant=zen\] (:where\()?\[data-slot\]/)
    for (const [prop] of declarations) assert.ok(['--ui-border-accented', '--ui-bg-accented'].includes(prop), prop)
  }
})

test('the Nuxt UI bridge draws the focus indicator of every Nuxt UI part from the ODS focus tokens, above the theme utilities', () => {
  const tree = postcss.parse(read('nuxt-ui/theme.css'))
  const rules = []
  tree.walkRules((rule) => rules.push(rule))
  // Utilities layer, (0,3,1) or more: outweighs Nuxt UI's `focus-visible:*` (0,2,0) and colour (0,1,0) classes.
  const focus = rules.filter((r) => r.parent.params === 'utilities')
  const wrapper = 'html[data-ods-variant] :is([data-slot]:is([class*="has-focus-visible:outline-"]:has(:focus-visible), [class*="has-[textarea:focus-visible]:outline-"]:has(textarea:focus-visible), [class*="has-[[contenteditable]:focus-visible]:outline-"]:has([contenteditable]:focus-visible)), [class*="/25"][class*="has-[>a:focus-visible]:outline-"]:has(> a:focus-visible))'
  assert.deepEqual(focus.map((r) => [r.selector, r.nodes.map((d) => `${d.prop}: ${d.value}`)]), [
    ['html[data-ods-variant] [data-slot]:focus-visible', [
      'outline-color: var(--ods-stroke-focus)',
      'outline-width: var(--ods-focus-ring-width)',
      // At least a 1px gap: an outline that touches a solid fill of a near colour does not show.
      'outline-offset: max(var(--ods-focus-ring-offset), 1px)',
      '--tw-ring-color: var(--ods-stroke-focus)',
    ]],
    // An invalid field, or one in an invalid group, keeps the error colour on its edge; the outline stays the focus colour.
    ['html[data-ods-variant] [data-slot]:is([aria-invalid=true], [aria-invalid=true] *):focus-visible', ['--tw-ring-color: var(--ods-stroke-error)']],
    // Parts that draw the focus of an element inside them, by the class Nuxt UI marks them with.
    [wrapper, [
      'outline-color: var(--ods-stroke-focus)',
      'outline-width: var(--ods-focus-ring-width)',
      'outline-offset: max(var(--ods-focus-ring-offset), 1px)',
      '--tw-ring-color: var(--ods-stroke-focus)',
    ]],
    [`${wrapper}:is([aria-invalid=true], :has(> [aria-invalid=true], [aria-invalid=true]:focus-visible, [aria-invalid=true] :focus-visible))`, ['--tw-ring-color: var(--ods-stroke-error)']],
    // Banner: inside the edge of its solid fill, in the page colour.
    [`${wrapper}[class*="outline-(--ui-bg)/25"]`, ['outline-color: var(--ods-surface-0)', 'outline-offset: calc(var(--ods-focus-ring-width) * -1)']],
    // Menu and listbox items: Nuxt UI resets their outline, and their popup clips anything outside them.
    ['html[data-ods-variant] [data-slot=item]:is([role^=menuitem], [role=option]):not([data-disabled]):is(:focus-visible, [data-highlighted]:not(:focus, [data-state=open], [data-slot=root]:not(:has(:is(input, textarea, [contenteditable]):focus)) *, [role=listbox]:has([role=option]:focus) *))', [
      'outline: var(--ods-focus-ring-width) solid var(--ods-stroke-focus)',
      'outline-offset: calc(var(--ods-focus-ring-width) * -1)',
    ]],
  ])
})

test('the generated Tailwind keys list every ODS theme key by namespace', async () => {
  const keys = read('src/nuxt-ui/theme-keys.ts')
  for (const [theme] of tailwindEntries(names)) {
    const [, namespace, key] = theme.match(/^--(\w+)-(ods-.+)$/)
    const group = keys.slice(keys.indexOf(`'${namespace}': [`), keys.indexOf(']', keys.indexOf(`'${namespace}': [`)))
    assert.ok(group.includes(`'${key}'`), `${namespace} ${key}`)
  }
  const sizes = tailwindEntries(names).filter(([t]) => t.startsWith('--text-')).map(([t]) => t.slice('--text-'.length))
  const colours = tailwindEntries(names).filter(([t]) => t.startsWith('--color-')).map(([t]) => t.slice('--color-'.length))
  assert.deepEqual(sizes.filter((k) => colours.includes(k)), [], 'text-<key> would be both a size and a colour')
})
