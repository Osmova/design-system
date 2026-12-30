// Node checks of the Tailwind, UnoCSS, daisyUI, Nuxt UI and shadcn/ui themes: freshness, names, compilation, collisions.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { compile } from '@tailwindcss/node'
import { createGenerator } from '@unocss/core'
import presetWind4 from '@unocss/preset-wind4'
import { parse, walk } from 'css-tree'
import { build as bundle } from 'esbuild'
import postcss from 'postcss'
import { PALETTE_ATTRS, PINNED_CASES, paletteCases, scanPalettes } from '../../../apps/sandbox-daisyui/tests/cases.mjs'
import { CDN_FONTS, DAISYUI, NUXT_UI, NUXT_UI_CURSOR, NUXT_UI_EDGES, NUXT_UI_FOCUS, NUXT_UI_FORCED, NUXT_UI_MUTED, NUXT_UI_SCOPE, SHADCN_UI, SHADCN_UI_FONTS, SHADCN_UI_HOOKS, SHADCN_UI_RULES, SHADCN_UI_SCOPE, TAILWIND_DEFAULTS, generate, isEntry, shadcnUiHook, tailwindEntries, tokenSets } from './build-adapters.mjs'
import { VARIANTS, compileTokens } from './build-tokens.mjs'
import { cascade, color, contrast, over, resolve } from './css-cascade.mjs'

const root = new URL('../', import.meta.url)
const base = fileURLToPath(root)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const pkg = JSON.parse(read('package.json'))
const tokenCss = compileTokens()
const sets = tokenSets(tokenCss)
const names = sets.universal
const CHECKBOX_SKIN = 'nuxt-ui/skins/checkbox.css'
const FILES = ['tailwind/theme.css', 'tailwind/dark.css', 'daisyui/theme.css', 'daisyui/cdn.css', 'nuxt-ui/theme.css', CHECKBOX_SKIN, 'shadcn/theme.css']

async function build(css, candidates) {
  const compiler = await compile(css, { base, onDependency: () => {} })
  return compiler.build(candidates)
}
const minify = (css) => css.replace(/\s+/g, ' ').replace(/\s*([{}:;,])\s*/g, '$1').replaceAll(';}', '}')

test('generated adapter themes are fresh', () => {
  for (const [path, content] of Object.entries(generate(names))) assert.equal(read(path), content, path)
})

test('every ODS name the adapter files read is a public manifest name declared in all 8 variants', () => {
  assert.ok(names.length > 400 && names.length < sets.manifest.length, `${names.length} of ${sets.manifest.length}`)
  for (const path of FILES) {
    const css = read(path)
    const used = [...css.matchAll(/var\(--ods-([\w-]+)(?=[,)])/g)].map((m) => m[1])
    assert.ok(path === 'tailwind/dark.css' || used.length > 0, path)
    for (const name of used) assert.ok(names.includes(name), `${path}: --ods-${name}`)
    if (path !== CHECKBOX_SKIN) assert.doesNotMatch(css, /--_ods-/, path)
  }
})

test('a table name missing from the manifest or from one variant, or a rule matching nothing, fails generation', () => {
  const shadcnOnly = sets.manifest.filter((n) => !names.includes(n))
  assert.ok(shadcnOnly.includes('color-accent-hover-rgb') && shadcnOnly.includes('shadcn-destructive'))
  assert.ok(!tailwindEntries(names).some(([, n]) => shadcnOnly.includes(n)))
  assert.throws(() => generate(names.filter((n) => n !== 'control-size-md')), /control-size-md/)
  assert.throws(() => generate(names.filter((n) => n !== 'fg-negative')), /fg-negative/)
  assert.throws(() => generate(names.filter((n) => n !== 'radius-control')), /radius-control/)
  assert.throws(() => generate(names.filter((n) => n !== 'sidebar-bg')), /sidebar-bg/)
  assert.throws(() => generate(names.filter((n) => !n.startsWith('radius-'))), /radius rule .* matches no token/)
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
  assert.deepEqual(selectors, [':root[data-ods-variant]', ':root[data-ods-variant][data-ods-scheme=dark]'])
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
  // The shadcn/ui sandbox also imports the runtime, so it builds all of core.
  const shadcnUi = JSON.parse(read('../../apps/sandbox-shadcn/package.json')).scripts
  for (const name of ['build', 'dev']) assert.match(shadcnUi[name], /^pnpm -C \.\.\/\.\.\/packages\/core build && vite\b/, name)
  assert.match(shadcnUi.test, /^pnpm build && playwright test$/)
  const headless = JSON.parse(read('../../apps/sandbox-headless/package.json')).scripts
  for (const name of ['build', 'dev']) assert.match(headless[name], /^pnpm -C \.\.\/\.\.\/packages\/core build && vite\b/, name)
  assert.match(headless.test, /^pnpm build && playwright test$/)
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
  assert.deepEqual(rules.map((r) => r.selector), [NUXT_UI_SCOPE, NUXT_UI_MUTED.selector, ...NUXT_UI_EDGES.map((r) => r.selector), NUXT_UI_CURSOR.selector, ...NUXT_UI_FOCUS.map((r) => r.selector), ...NUXT_UI_FORCED.map((r) => r.selector)])
  for (const rule of rules.slice(0, 2 + NUXT_UI_EDGES.length)) assert.equal(`${rule.parent.name} ${rule.parent.params}`, 'layer theme')
  for (const rule of rules.slice(-NUXT_UI_FORCED.length)) {
    assert.equal(rule.parent.params, '(forced-colors: active)')
    assert.equal(`${rule.parent.parent.name} ${rule.parent.parent.params}`, 'layer utilities')
    assert.match(rule.selector, /:not\((:focus-visible, )?:has\((:is\(textarea, \[contenteditable\]\))?:focus-visible\)\)$/, 'the focus outline is never replaced')
  }
  const [bridge, muted] = rules
  assert.deepEqual(bridge.nodes.map((d) => d.prop), NUXT_UI.map(([name]) => name))
  assert.equal(bridge.nodes.find((d) => d.prop === '--ui-radius').value, 'calc(var(--ods-radius-control) / 1.5)')
  assert.deepEqual(muted.nodes.map((d) => `${d.prop}: ${d.value}`), [
    '--ui-text-muted: color-mix(in srgb, var(--ods-text), var(--ods-text-muted))',
    '--ui-border-accented: color-mix(in srgb, var(--ods-border), var(--ods-stroke-strong) 40%)',
  ])
})

test('the Nuxt UI bridge sets the hand cursor in the base layer, at zero specificity: any `cursor-*` class wins', () => {
  const tree = postcss.parse(read('nuxt-ui/theme.css'))
  const rules = []
  tree.walkDecls('cursor', (decl) => rules.push(decl.parent))
  assert.deepEqual(rules.map((r) => r.nodes.map(String)), [['cursor: pointer']])
  assert.equal(`${rules[0].parent.name} ${rules[0].parent.params}`, 'layer base')
  const { children } = parse(rules[0].selector, { context: 'selectorList' })
  for (const selector of children) for (const node of selector.children) assert.ok(node.type === 'Combinator' || (node.type === 'PseudoClassSelector' && node.name === 'where'), rules[0].selector)
})

test('native checkbox paint in the Nuxt UI bridge is opt-in and does not apply to print', () => {
  assert.match(read('nuxt-ui/theme.css'), /^@import "\.\/skins\/checkbox\.css";/m)
  const checkbox = postcss.parse(read(CHECKBOX_SKIN))
  checkbox.walkRules((rule) => {
    for (const selector of rule.selectors) assert.match(selector, /^:where\(html\[data-ods-variant\] input\.ods-native-checkbox\[type=checkbox\]/)
  })
  checkbox.walkDecls('appearance', (decl) => {
    assert.equal(decl.parent.parent.params, decl.value === 'none' ? 'screen' : '(forced-colors: active)')
  })
})

test('the native checkbox fallback stays readable in default and shadcn', () => {
  const tree = postcss.parse(read(CHECKBOX_SKIN))
  const paint = (prop, state = '', pseudo = '') => {
    let value
    tree.walkDecls(prop, (decl) => {
      if (decl.parent.selector === `:where(html[data-ods-variant] input.ods-native-checkbox[type=checkbox]${state})${pseudo}`) {
        value = decl.value
      }
    })
    assert.ok(value, `${prop} ${state}${pseudo}`)
    return value
  }
  const checkedState = ':is(:checked, :indeterminate)'
  const edge = paint('--_ods-nx-native-edge')
  const fill = paint('background-color', checkedState)
  const mark = paint('background-color', checkedState, '::after')
  const cases = everyCase().filter(({ variant }) => variant === 'default' || variant === 'shadcn')
  assert.ok(cases.length >= 4)
  for (const c of cases) {
    const values = cascade([tokenCss, read(`nuxt-ui/skins/${c.variant}.css`)], htmlOf(c, c.scheme))
    const paintColor = (value) => color(resolve(values, value))
    const page = paintColor('var(--ods-surface-0)')
    const checked = over(paintColor(fill), page)
    assert.ok(contrast(over(paintColor(edge), page), page) >= 3, `${c.label} unchecked edge`)
    assert.ok(contrast(checked, page) >= 3, `${c.label} checked fill`)
    assert.ok(contrast(over(paintColor(mark), checked), checked) >= 3, `${c.label} checked mark`)
  }
})

test('the Nuxt UI bridge strengthens control edges in ink and zen only, on the control itself', () => {
  assert.ok(NUXT_UI_EDGES.length > 0)
  const edges = NUXT_UI_EDGES.filter(({ declarations }) => declarations.some(([prop]) => prop === '--ui-border'))
  assert.equal(edges.length, 2, 'the controls, and what they contain')
  for (const { selector } of edges) assert.match(selector, /^html:is\(\[data-ods-variant=ink\], \[data-ods-variant=zen\]\) (:where\()?:is\(\[data-slot/)
  for (const { selector, declarations } of NUXT_UI_EDGES.filter((r) => !edges.includes(r))) {
    assert.match(selector, /^html\[data-ods-variant=zen\] (:where\()?(:is\()?\[data-slot[\]=]/)
    for (const [prop] of declarations) assert.ok(['--ui-border-accented', '--ui-bg-accented'].includes(prop), prop)
  }
})

test('on ink and zen, the edge of a Nuxt UI control that reads the default border is at 3:1 or more, at rest and on hover, and a divider stays light', () => {
  const css = read('nuxt-ui/theme.css')
  const [control, inside] = NUXT_UI_EDGES.filter(({ declarations }) => declarations.some(([prop]) => prop === '--ui-border')).map((r) => r.selector)
  const scope = control.slice(0, control.indexOf(') ') + 1)
  // The values on the control and on its children: the rule that sets them, moved to <html>.
  const on = (selector) => css.replace(`${selector} {`, `${scope}:is([data-ods-variant]) {`)
  const ratios = (sheet, c, names) => {
    const values = cascade([tokenCss, sheet], htmlOf(c, c.scheme))
    return names.flatMap((name) => [0, 1, 2, 3].map((n) => {
      const surface = color(resolve(values, `var(--ods-surface-${n})`))
      return contrast(over(color(resolve(values, `var(${name})`)), surface), surface)
    }))
  }
  const cases = everyCase().filter((c) => ['ink', 'zen'].includes(c.variant))
  assert.ok(cases.length >= 8, `${cases.length} cases`)
  for (const c of cases) {
    assert.ok(Math.min(...ratios(on(control), c, ['--ui-border', '--ui-border-accented'])) >= 3, `${c.label} on the control`)
    for (const sheet of [css, on(inside)]) assert.ok(Math.max(...ratios(sheet, c, ['--ui-border'])) < 3, `${c.label} --ui-border elsewhere`)
  }
  for (const variant of VARIANTS.filter((v) => !['ink', 'zen'].includes(v))) assert.deepEqual(cascade([on(control)], htmlOf({ variant }, 'light')), cascade([css], htmlOf({ variant }, 'light')), variant)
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
    // Ink and zen: not under a pointer that moved last (the Vue plugin's marker), where their wash is enough. Forced colours still paint it.
    ['html:is([data-ods-variant=ink], [data-ods-variant=zen])[data-ods-pointer] [data-slot=item]:is([role^=menuitem], [role=option]):not([data-disabled]):is(:focus-visible, [data-highlighted]:not(:focus, [data-state=open], [data-slot=root]:not(:has(:is(input, textarea, [contenteditable]):focus)) *, [role=listbox]:has([role=option]:focus) *)):hover', ['outline-color: transparent']],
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

// ── shadcn/ui ─────────────────────────────────────────────────────────────

// The file `shadcn init` writes, plus the two ODS imports.
const globals = read('../../apps/sandbox-shadcn/src/index.css')
const stock = globals.replaceAll(/^@import .*$/gm, '')
const bridge = read('shadcn/theme.css')
const SCHEMES = ['light', 'dark']
const htmlOf = ({ variant, attrs }, scheme) => ({ attrs: { 'data-ods-variant': variant, 'data-ods-scheme': scheme, ...attrs }, classes: scheme === 'dark' ? ['dark'] : [] })
const everyCase = () => paletteCases(scanPalettes(tokenCss)).flatMap((c) => SCHEMES.map((scheme) => ({ ...c, scheme, label: `${c.label}/${scheme}` })))
const contract = SHADCN_UI.map(([name]) => name)
const bridged = [...contract, ...SHADCN_UI_FONTS.map(([name]) => name), ...SHADCN_UI_HOOKS.map(([name]) => shadcnUiHook(name)), 'font-family']
const [LINK, FIELD_FILL, ERROR_FILL] = ['--text-color-primary', '--background-color-input', '--background-color-destructive'].map(shadcnUiHook)
const without = (rule) => bridge.replace(rule.selector, '.unused')

test('the shadcn/ui bridge maps the variables a stock globals.css declares, and no other', () => {
  const declared = new Set()
  postcss.parse(stock).walkRules((rule) => { if ([':root', '.dark'].includes(rule.selector)) rule.walkDecls(/^--/, (d) => declared.add(d.prop)) })
  const read = [...stock.matchAll(/^\s*--color-[\w-]+: var\((--[\w-]+)\);/gm)].map((m) => m[1])
  assert.ok(declared.size > 30 && read.length > 30)
  assert.deepEqual([...new Set([...declared, ...read])].filter((name) => !contract.includes(name)), [])
  assert.deepEqual(contract.filter((name) => !declared.has(name)), [])
})

test('the shadcn/ui bridge wins over a stock globals.css placed before or after it, in every variant and scheme', () => {
  const [scope] = postcss.parse(bridge).nodes.filter((n) => n.type === 'rule')
  assert.equal(scope.selector, SHADCN_UI_SCOPE)
  assert.deepEqual(scope.nodes.map((d) => d.prop), bridged)
  assert.doesNotMatch(bridge, /!important/)
  for (const c of everyCase()) {
    const html = htmlOf(c, c.scheme)
    const alone = cascade([tokenCss, bridge], html)
    const before = cascade([tokenCss, bridge, stock], html), after = cascade([tokenCss, stock, bridge], html)
    for (const name of bridged) {
      assert.match(alone[name], /var\(--ods-|^0 0 #0000$/, name)
      assert.equal(before[name], alone[name], `${c.label} ${name}, bridge first`)
      assert.equal(after[name], alone[name], `${c.label} ${name}, bridge last`)
    }
  }
  // Without the attribute, or against a heavier rule, the stock value stays.
  assert.match(cascade([tokenCss, bridge, stock], { attrs: {} })['--primary'], /^oklch/)
  assert.equal(cascade([tokenCss, bridge, 'html[data-ods-variant] { --primary: red; }'], htmlOf({ variant: 'zen' }, 'light'))['--primary'], 'red')
})

// [text, fill, fill opacity]: shadcn/ui's own classes, over the page and over a card.
const TEXT_PAIRS = [
  ['--foreground', '--background'], ['--muted-foreground', '--background'], ['--muted-foreground', '--card'], ['--muted-foreground', '--popover'],
  ...contract.filter((n) => n.endsWith('-foreground') && n !== '--foreground').map((n) => [n, n.slice(0, -'-foreground'.length)]),
  [LINK, '--background'], [LINK, '--card'],
  ['--destructive', '--background'], ['--destructive', '--card'], ['--destructive', '--popover'],
]
const EDGE_PAIRS = [
  ...['--background', '--card', '--popover', '--muted'].map((under) => ['--ring', under]), ['--sidebar-ring', '--sidebar'],
  ['--destructive', '--background'], ...[1, 2, 3, 4, 5].map((n) => [`--chart-${n}`, '--card']),
]
function shadcnPairs(sheets, c) {
  const values = cascade(sheets, htmlOf(c, c.scheme))
  const paint = (name) => color(resolve(values, `var(${name})`))
  const page = over(paint('--background'), c.scheme === 'dark' ? [0, 0, 0, 1] : [1, 1, 1, 1])
  const pair = (kind, text, fill, minimum, opacity = 1, under = page) => {
    const base = over(paint(fill), under, opacity)
    return { label: `${c.label} ${kind} ${text} on ${fill}`, minimum, ratio: contrast(over(typeof text === 'string' ? paint(text) : text, base), base) }
  }
  const pairs = [...TEXT_PAIRS.map(([text, fill]) => pair('text', text, fill, 4.5)), ...EDGE_PAIRS.map(([edge, fill]) => pair('edge', edge, fill, 3))]
  const dark = c.scheme === 'dark'
  for (const surface of ['--background', '--card']) {
    const under = over(paint(surface), page)
    pairs.push(pair(`wash over ${surface}`, '--destructive', ERROR_FILL, 4.5, dark ? 0.2 : 0.1, under))
    pairs.push(pair(`solid over ${surface}`, [1, 1, 1, 1], ERROR_FILL, 4.5, dark ? 0.6 : 1, under))
    if (dark) for (const text of ['--foreground', '--muted-foreground']) pairs.push(pair(`field over ${surface}`, text, FIELD_FILL, 4.5, 0.3, under))
  }
  // The thumb of a switch that is on, with the variables rebound on the switch itself.
  const inSwitch = cascade(sheets.map((css) => css.replaceAll(/ \[data-slot=switch\][^{]*/g, ' ')), htmlOf(c, c.scheme))
  pairs.push(pair('thumb', color(resolve(inSwitch, `var(${dark ? '--primary-foreground' : '--background'})`)), '--primary', 3))
  return pairs
}
const failing = (pairs) => pairs.filter((p) => !(p.ratio >= p.minimum)).map((p) => `${p.label} ${p.ratio.toFixed(2)}`)

test('every shadcn/ui text pair reaches 4.5:1, and the opaque ring, switch thumb and charts 3:1, in the 8 variants, their palettes and both schemes', () => {
  const cases = everyCase()
  assert.equal(cases.length, PINNED_CASES.length * 2)
  const pairs = cases.flatMap((c) => shadcnPairs([tokenCss, bridge, stock], c))
  assert.equal(pairs.length, cases.length * (TEXT_PAIRS.length + EDGE_PAIRS.length) + PINNED_CASES.length * (5 + 9), 'light and dark pairs of every case')
  assert.deepEqual(failing(pairs), [])
  const need = (part, label) => {
    const rule = SHADCN_UI_RULES.find((r) => r.selector.includes(part))
    assert.ok(failing(cases.flatMap((c) => shadcnPairs([tokenCss, without(rule)], c))).some((f) => f.startsWith(label)), label)
  }
  need('accent=blue', 'shadcn/gray/blue/light wash over --card')
  need('data-slot=switch', 'term/light thumb')
  const weak = `${SHADCN_UI_SCOPE} { --muted-foreground: var(--ods-border); --ring: var(--ods-border-subtle) }`
  const caught = failing(cases.flatMap((c) => shadcnPairs([tokenCss, bridge, weak], c)))
  assert.ok(caught.some((f) => f.includes('--muted-foreground on')) && caught.some((f) => f.includes('--ring on')))
})

test('a highlighted option shows in every variant, and no bridged shadow is `none`', () => {
  const problems = (sheets) => everyCase().flatMap((c) => {
    const values = cascade(sheets, htmlOf(c, c.scheme))
    const paint = (name) => color(resolve(values, `var(${name})`))
    const flat = SHADCN_UI_HOOKS.filter(([n]) => n.startsWith('--shadow-') && resolve(values, `var(${shadcnUiHook(n)})`) === 'none').map(([n]) => `${c.label} ${n} is none`)
    return [...flat, ...[['--accent', '--popover'], ['--muted', '--background'], ['--secondary', '--background'], ['--sidebar-accent', '--sidebar', 1.02]].filter(([a, b, least = 1.05]) => contrast(paint(a), paint(b)) < least).map(([a]) => `${c.label} ${a} does not show`)]
  })
  assert.deepEqual(problems([tokenCss, bridge]), [])
  const plain = problems([tokenCss, bridge.slice(0, bridge.indexOf(SHADCN_UI_RULES[1].selector))])
  assert.ok(plain.includes('ink/light --sidebar-accent does not show') && plain.includes('term/dark --shadow-md is none') && plain.includes('one/light --shadow-sm is none'))
})

test('stock shadcn/ui classes compile to the bridged variables, with dark: on the ODS scheme', async () => {
  const candidates = ['bg-primary', 'text-primary', 'bg-destructive/10', 'text-destructive', 'bg-input', 'border-input', 'shadow-md', 'font-heading', 'dark:bg-input/30']
  const app = globals.replace('@import "@osmova/design-system/css";', '').replace('@import "tw-animate-css";', '').replace('@osmova/design-system/shadcn/theme.css', './shadcn/theme.css')
  const declared = '@custom-variant dark (&:is(.dark *));'
  assert.ok(app.includes(declared))
  const css = minify(await build(app, candidates))
  const hook = (name) => `var(${shadcnUiHook(name)},${SHADCN_UI_HOOKS.find(([n]) => n === name)[2].replaceAll(', ', ',')})`
  for (const rule of ['.bg-primary{background-color:var(--primary)}', `.text-primary{color:${hook('--text-color-primary')}}`, '.text-destructive{color:var(--destructive)}',
    `.bg-input{background-color:${hook('--background-color-input')}}`, '.border-input{border-color:var(--input)}', '.font-heading{font-family:var(--font-sans)}', `.shadow-md{--tw-shadow:${hook('--shadow-md')};`,
    `.bg-destructive\\/10{background-color:${hook('--background-color-destructive')};`, '.dark\\:bg-input\\/30:is(.dark *){']) assert.ok(css.includes(rule), rule)
  // Without the app's own line, the bridge declares the variant, at the same weight.
  const bare = minify(await build(app.replace(declared, ''), candidates))
  assert.ok(bare.includes('.dark\\:bg-input\\/30:is([data-ods-scheme=dark] *){'))
  assert.doesNotMatch(bare, /\.dark \*|prefers-color-scheme/)
})

test('without the ODS attributes, stock shadcn/ui classes keep their stock values', async () => {
  const classes = { 'text-primary': 'color', 'bg-input': 'background-color', 'bg-destructive': 'background-color', 'font-mono': 'font-family', 'font-heading': 'font-family',
    ...Object.fromEntries(['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'].map((size) => [`shadow-${size}`, '--tw-shadow'])) }
  const app = globals.replaceAll(/^@import "(@osmova|tw-animate).*$/gm, '')
  const painted = async (css, attrs = {}) => {
    const sheets = [tokenCss, await build(css, Object.keys(classes))]
    return Object.fromEntries(Object.entries(classes).map(([name, property]) => {
      const values = cascade(sheets, { attrs, classes: [name] })
      return [name, resolve(values, values[property])]
    }))
  }
  const stockValues = await painted(app)
  const themed = app.replace('@import "tailwindcss";', (line) => `${line}\n@import "./shadcn/theme.css";`)
  assert.match(stockValues['shadow-md'], /^0 4px 6px -1px rgb/)
  assert.deepEqual(await painted(themed), stockValues)
  await assert.rejects(painted(`${app}\n@theme inline { --shadow-md: var(--shadow-md); }`), /--shadow-md reads itself/)
  const ods = await painted(themed, { 'data-ods-variant': 'zen', 'data-ods-scheme': 'light' })
  for (const name of Object.keys(classes)) assert.notEqual(ods[name], stockValues[name], name)
})

// ── UnoCSS ────────────────────────────────────────────────────────────────

// Bundled from source: the root build runs this file before the runtime is compiled.
async function loadPresetOds() {
  const { outputFiles } = await bundle({ entryPoints: [join(base, 'src/unocss/index.ts')], bundle: true, format: 'esm', write: false, logLevel: 'silent' })
  return (await import(`data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`)).presetOds
}
async function unoCss(presets, classes) {
  const { css } = await (await createGenerator({ presets })).generate(new Set(classes), { preflights: true })
  return css
}
// class -> [selector suffix, declarations], with theme variables inlined, as Tailwind's `@theme inline` does.
function utilities(css, classes) {
  const root = postcss.parse(css), theme = {}, found = {}
  root.walkRules((rule) => { if (rule.selector.startsWith(':root')) rule.walkDecls(/^--/, (d) => { theme[d.prop] = d.value }) })
  const inline = (value) => value.replace(/color-mix\(in srgb, (var\([\w-]+\)) var\(--un-[\w-]+-opacity\), transparent\)/, '$1')
    .replace(/var\((--[\w-]+-ods-[\w-]+|--font-mono)\)/g, (all, name) => theme[name] ?? all).replaceAll('--un-', '--tw-').replace(/\s+/g, ' ')
  const escaped = new Map(classes.map((c) => [`.${c.replace(/[:/]/g, '\\$&')}`, c]))
  root.walkRules((rule) => {
    for (const selector of rule.selectors) {
      const head = selector.match(/^\.(?:\\.|[\w-])+/)?.[0]
      if (!escaped.has(head)) continue
      const declarations = rule.nodes.filter((n) => n.type === 'decl').map((d) => [d.prop.replace('--un-', '--tw-'), inline(d.value)])
      found[escaped.get(head)] = [selector.slice(head.length).replace(/\s+/g, ' '), Object.fromEntries(declarations)]
    }
  })
  return found
}

test('the UnoCSS preset produces the declarations and variants of the Tailwind theme, class by class', async () => {
  const prefix = { color: 'bg', radius: 'rounded', spacing: 'h', text: 'text', shadow: 'shadow' }
  const classes = tailwindEntries(names).map(([theme]) => theme.replace(/^--(\w+)-/, (_, ns) => `${prefix[ns]}-`))
  classes.push('text-ods-text-muted', 'border-ods-border', 'p-ods-md', 'gap-ods-sm', 'font-mono', 'ods-dark:order-2', 'ods-light:order-3', 'dark:order-4', ...VARIANTS.map((v) => `ods-${v}:order-1`),
    'not-dark:order-5', 'not-ods-dark:order-6', 'not-ods-zen:order-7', 'leading-ods-md', 'basis-ods-md',
    ...['inset', 'inset-x', 'inset-y', 'inset-bs', 'inset-be', 'top', 'right', 'bottom', 'left', 'start', 'end', 'translate', 'translate-x', 'translate-y', 'translate-z', 'indent'].flatMap((u) => [`${u}-ods-md`, `-${u}-ods-md`]))
  const presetOds = await loadPresetOds()
  const tailwind = utilities(await build('@import "tailwindcss"; @import "./tailwind/theme.css"; @import "./tailwind/dark.css";', classes), classes)
  assert.deepEqual(classes.filter((c) => !tailwind[c]), [], 'Tailwind generates every class')
  for (const [order, presets] of [['after', [presetWind4(), presetOds()]], ['before', [presetOds(), presetWind4()]]]) {
    const css = await unoCss(presets, classes)
    const uno = utilities(css, classes)
    // Same selectors, but `:is` where Tailwind relies on order: see the next test.
    for (const c of classes) assert.deepEqual(uno[c], [tailwind[c][0].replace(/^:where/, ':is').replace(/^:not\(:where\((.*)\)\)$/, ':not($1)'), tailwind[c][1]], `${c}, presetOds ${order} presetWind4`)
    assert.match(css, /--default-font-family: var\(--ods-font-family\);/)
    assert.match(css, /--default-monoFont-family: var\(--ods-font-family-mono\);/)
  }
  // The comparison is not empty: presetWind4 alone has none of the classes but `font-mono` and its own `dark:` and `not-dark:`.
  const alone = utilities(await unoCss([presetWind4()], classes), classes)
  assert.deepEqual(Object.keys(alone), ['font-mono', 'not-dark:order-5'], 'its own dark: is a prefix, `.dark .dark\\:order-4`')
  for (const c of Object.keys(alone)) assert.notDeepEqual(alone[c], tailwind[c], c)
  // Sizes with a line height of their own keep it.
  const sized = utilities(await unoCss([presetWind4(), presetOds()], ['text-sm', 'text-ods-body/6']), ['text-sm', 'text-ods-body/6'])
  for (const c of ['text-sm', 'text-ods-body/6']) assert.ok(sized[c][1]['line-height'], c)
})

test('a UnoCSS utility under an ODS variant or scheme wins over the plain one, whatever the property', async () => {
  const pairs = [['hidden', 'block', 'display'], ['text-ods-secondary', 'text-ods-primary', 'color'], ['text-red-500', 'text-blue-500', 'color'], ['bg-white', 'bg-red-500/50', 'background-color'],
    ['p-ods-md', 'p-1', 'padding'], ['rounded-ods-field', 'rounded-ods-box', 'border-radius'], ['h-ods-control-md', 'h-4', 'height'], ['shadow-ods-md', 'shadow-ods-lg', '--un-shadow'], ['text-ods-h1', 'text-ods-body', 'font-size']]
    .flatMap(([a, b, property]) => [[a, b, property], [b, a, property]])
  const active = { attrs: { 'data-ods-variant': 'zen', 'data-ods-scheme': 'dark' } }
  const scopes = { dark: active, 'ods-dark': active, 'ods-zen': active, 'ods-light': { attrs: { 'data-ods-variant': 'zen', 'data-ods-scheme': 'light' } } }
  const presetOds = await loadPresetOds()
  const cases = Object.entries(scopes).flatMap(([variant, on]) => pairs.map(([plain, other, property]) => ({ plain, scoped: `${variant}:${other}`, property, on, off: { attrs: variant === 'ods-light' ? active.attrs : {} } })))
  const root = postcss.parse(await unoCss([presetWind4(), presetOds()], cases.flatMap((c) => [c.plain, c.scoped])))
  root.walkAtRules('supports', (at) => at.replaceWith(at.nodes))
  const css = root.toString()
  const lost = (sheet) => cases.filter(({ plain, scoped, property, on }) => {
    const value = (classes) => cascade([sheet], { ...on, classes })[property]
    assert.ok(value([plain]) && value([scoped]) && value([plain]) !== value([scoped]), `${plain} ${scoped}`)
    return value([plain, scoped]) !== value([scoped])
  }).map((c) => `${c.plain} ${c.scoped}`)
  assert.deepEqual(lost(css), [])
  for (const { plain, scoped, property, off } of cases) assert.equal(cascade([css], { ...off, classes: [plain, scoped] })[property], cascade([css], { ...off, classes: [plain] })[property], `${scoped} off`)
  assert.ok(lost(css.replaceAll(':is(', ':where(')).includes('hidden dark:block'), 'the comparison sees a lost cascade')
})

test('the UnoCSS peer is optional and its pinned version is the installed one', () => {
  assert.equal(JSON.parse(read('node_modules/@unocss/preset-wind4/package.json')).version, pkg.devDependencies['@unocss/preset-wind4'])
  assert.equal(pkg.peerDependencies['@unocss/preset-wind4'], `^${pkg.devDependencies['@unocss/preset-wind4']}`)
  assert.ok(pkg.peerDependenciesMeta['@unocss/preset-wind4'].optional)
})
