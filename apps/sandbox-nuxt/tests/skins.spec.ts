// Skin layer gates on the packed build: the skins coexist through twMerge, the built CSS holds the
// merged skins' classes and nothing else, every var(--ods-*) the compiled skin rules read is a
// manifest token, and private names are only the skins' --_ods-nx-* and ink's drawings (architecture 4.3).
import { readdirSync, readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { mergeSkins, odsTwMergeConfig } from '@osmova/design-system/nuxt-ui'
import { defaultSkin } from '@osmova/design-system/nuxt-ui/skins/default'
import { inkSkin } from '@osmova/design-system/nuxt-ui/skins/ink'
import { shadcnSkin } from '@osmova/design-system/nuxt-ui/skins/shadcn'
import { zenSkin } from '@osmova/design-system/nuxt-ui/skins/zen'
import { compiledReads, coexistence, cssClasses, cssRules, skinClasses } from './skin-checks'
import { evidence, read } from './support'

const SKINS = [defaultSkin, inkSkin, shadcnSkin]
// Classes only a skin layer (or an app override of it) produces.
const MARKED = /_ods-nx-|(^|:)ods-(default|shadcn|win|ink|one|term|zen|glass):/

const builtCss = (output: string) => {
  const dir = join(output, 'public/_nuxt')
  return readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')
}

test('skins coexist: merging all, zen included, keeps every class each skin keeps alone, per slot and variant combination', async () => {
  const nuxtUi = join(realpathSync('node_modules/@nuxt/ui'), 'package.json')
  const require = createRequire(nuxtUi)
  const { createTV } = await import(require.resolve('tailwind-variants'))
  const { erased, checked, renders } = await coexistence([...SKINS, zenSkin], {
    tv: createTV({ twMergeConfig: odsTwMergeConfig }),
    mergeSkins,
    theme: async (name: string) => (await import(join(process.cwd(), `.nuxt/ui/${name}.ts`))).default,
  })
  expect(erased).toEqual([])
  expect(checked).toBeGreaterThan(0)
  evidence('skins-coexist.json', JSON.stringify({ checked, renders }, null, 2))
})

test('every skinned component builds through tailwind-variants for every variant value a skin sets', async () => {
  const nuxtUi = join(realpathSync('node_modules/@nuxt/ui'), 'package.json')
  const { createTV } = await import(createRequire(nuxtUi).resolve('tailwind-variants'))
  const { mergeSkins } = await import('@osmova/design-system/nuxt-ui')
  const tv = createTV({ twMergeConfig: odsTwMergeConfig })
  const ui = mergeSkins(SKINS) as Record<string, any>
  let calls = 0
  for (const [name, config] of Object.entries(ui)) {
    if (name === 'tv') continue // the twMerge config, not a component
    const theme = (await import(join(process.cwd(), `.nuxt/ui/${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}.ts`))).default
    const component = tv({ extend: tv(theme), ...config })
    const values = Object.entries(config.variants ?? {}).flatMap(([key, vs]) => Object.keys(vs as object).map((v) => ({ [key]: v })))
    for (const props of [{}, ...values]) {
      const slots = component({ ...theme.defaultVariants, ...props })
      for (const [slot, fn] of Object.entries(slots)) {
        const classes = (fn as () => string | undefined)() ?? ''
        expect(classes, `${name}.${slot} ${JSON.stringify(props)}`).not.toMatch(/\[object |undefined/)
        calls++
      }
    }
  }
  expect(calls).toBeGreaterThan(0)
})

test('built CSS holds the merged skins\' classes and no other skin class; the control build holds none', () => {
  const skins = new Set(SKINS.flatMap((s) => skinClasses(s.ui)))
  const app = new Set<string>()
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))
  for (const file of walk('app')) for (const token of readFileSync(file, 'utf8').split(/[\s"'`]+/)) if (MARKED.test(token)) app.add(token)
  const all = cssClasses(builtCss('.output'))
  const built = [...all].filter((c) => MARKED.test(c))
  const stray = built.filter((c) => !skins.has(c) && !app.has(c))
  expect(stray, 'skin-layer classes no merged skin or app source produces').toEqual([])
  const missing = [...skins].filter((c) => !all.has(c))
  expect(missing, 'skin classes Tailwind did not generate (is the skin .css imported?)').toEqual([])
  expect(built.length).toBeGreaterThan(0)
  const control = [...cssClasses(builtCss('.output-control'))].filter((c) => MARKED.test(c))
  expect(control).toEqual([])
})

test('the compiled skin rules and variable scopes read manifest --ods-* tokens and only --_ods-nx-* private names', () => {
  const manifest = new Set(JSON.parse(read('@osmova/design-system/tokens.json')).tokens.map((t: { name: string }) => t.name))
  const skins = new Set(SKINS.flatMap((s) => skinClasses(s.ui)))
  const css = builtCss('.output')
  const { reads, rules, scopes } = compiledReads(css, skins, ['default', 'ink', 'shadcn'].map((v) => read(`@osmova/design-system/nuxt-ui/skins/${v}.css`)))
  expect(rules).toBeGreaterThan(0)
  expect(scopes, 'the skins\' variable scopes are in the built CSS').toBeGreaterThan(0)
  expect([...reads].filter((v) => v.startsWith('--ods-') && !manifest.has(v)), 'reads outside the token manifest').toEqual([])
  expect([...reads].filter((v) => v.startsWith('--_ods-') && !/^--_ods-(nx|ink)-/.test(v)), 'private reads outside --_ods-nx-* and the ink drawings').toEqual([])
  // Only the skins set --_ods-nx-*: no rule outside them in the built CSS declares one.
  const declared = cssRules(css).filter((r) => r.decls.some(([p]) => p.startsWith('--_ods-nx-')))
    .map((r) => r.chain.join(' ')).filter((chain) => ![...cssClasses(chain)].some((c) => skins.has(c)) && !/data-ods-variant=/.test(chain))
  expect(declared, 'rules outside the skins that set --_ods-nx-*').toEqual([])
})
