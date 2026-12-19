// Skin layer gates on the packed build: both skins coexist through twMerge, the built CSS holds the
// merged skins' classes and nothing else, every var(--ods-*) the compiled skin rules read is a
// manifest token, and private names are only the skins' --_ods-nx-* (architecture 4.3).
import { readdirSync, readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { odsTwMergeConfig } from '@osmova/design-system/nuxt-ui'
import { defaultSkin } from '@osmova/design-system/nuxt-ui/skins/default'
import { shadcnSkin } from '@osmova/design-system/nuxt-ui/skins/shadcn'
import { read } from './support'

const SKINS = [defaultSkin, shadcnSkin]
// Classes only a skin layer (or an app override of it) produces.
const MARKED = /_ods-nx-|(^|:)ods-(default|shadcn|win|ink|one|term|zen|glass):/

function* strings(value: unknown): Generator<string> {
  if (typeof value === 'string') yield value
  else if (Array.isArray(value)) for (const v of value) yield* strings(v)
  else if (value && typeof value === 'object') for (const v of Object.values(value)) yield* strings(v)
}
const split = (s: string) => s.split(/\s+/).filter(Boolean)
/** Every class a skin sets (slot, variant and compound classes; not compound conditions). */
const skinClasses = (ui: Record<string, any>) => Object.values(ui).flatMap((c) => [c.base, c.slots, c.variants, ...(c.compoundVariants ?? []).map((v: any) => v.class ?? v.className)])
  .flatMap((v) => [...strings(v)]).flatMap(split)

/** Classes a skin applies to one slot of one component, in tailwind-variants order. */
function slotClasses(config: any, slot: string): string[] {
  const out: string[] = []
  const of = (value: unknown) => {
    if (typeof value === 'string' || Array.isArray(value)) { if (slot === 'base') out.push(...[...strings(value)].flatMap(split)) } else if (value && typeof value === 'object' && slot in value) out.push(...[...strings((value as any)[slot])].flatMap(split))
  }
  if (config.slots?.[slot]) out.push(...[...strings(config.slots[slot])].flatMap(split))
  for (const values of Object.values(config.variants ?? {})) for (const v of Object.values(values as object)) of(v)
  for (const compound of config.compoundVariants ?? []) of(compound.class ?? compound.className)
  return out
}

/** Class names in a compiled stylesheet's selectors, unescaped. */
function cssClasses(css: string) {
  const unescape = (s: string) => s.replace(/\\([0-9a-fA-F]{1,6}) ?|\\(.)/g, (_, hex, ch) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : ch))
  const out = new Set<string>()
  for (const m of css.matchAll(/\.((?:\\[0-9a-fA-F]{1,6} ?|\\.|[\w-])+)/g)) out.add(unescape(m[1]))
  return out
}
const builtCss = (output: string) => {
  const dir = join(output, 'public/_nuxt')
  return readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')
}

test('skins coexist: merging both keeps every class each skin keeps alone, slot by slot', async () => {
  const nuxtUi = join(realpathSync('node_modules/@nuxt/ui'), 'package.json')
  const { extendTailwindMerge } = await import(createRequire(nuxtUi).resolve('tailwind-merge'))
  const merge = extendTailwindMerge(odsTwMergeConfig)
  const components = new Set(SKINS.flatMap((s) => Object.keys(s.ui)))
  let checked = 0
  for (const component of components) {
    const configs = SKINS.map((s) => (s.ui as any)[component] ?? {})
    const slots = new Set(configs.flatMap((c) => [...Object.keys(c.slots ?? {}), 'base',
      ...Object.values(c.variants ?? {}).flatMap((vs: any) => Object.values(vs).flatMap((v: any) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v) : [])))]))
    for (const slot of slots) {
      const own = configs.map((c) => slotClasses(c, slot))
      const together = new Set(split(merge(own.flat().join(' '))))
      for (const [i, classes] of own.entries()) {
        for (const c of split(merge(classes.join(' ')))) {
          expect(together.has(c), `${SKINS[i].variant} ${component}.${slot}: ${c} is erased by another skin`).toBe(true)
          checked++
        }
      }
    }
  }
  expect(checked).toBeGreaterThan(0)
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

test('the compiled skin rules read manifest --ods-* tokens and only --_ods-nx-* private names', () => {
  const manifest = new Set(JSON.parse(read('@osmova/design-system/tokens.json')).tokens.map((t: { name: string }) => t.name))
  const skins = new Set(SKINS.flatMap((s) => skinClasses(s.ui)))
  const css = builtCss('.output').replace(/\/\*[\s\S]*?\*\//g, '')
  const reads = new Set<string>()
  let rules = 0
  // Flat scan of `selector { body }` blocks: nested at-rules keep their innermost selector block.
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (![...cssClasses(m[1])].some((c) => skins.has(c))) continue
    rules++
    for (const v of m[2].matchAll(/var\((--_?ods-[\w-]+)/g)) reads.add(v[1])
  }
  for (const file of ['default', 'shadcn']) {
    for (const v of read(`@osmova/design-system/nuxt-ui/skins/${file}.css`).matchAll(/var\((--_?ods-[\w-]+)/g)) reads.add(v[1])
  }
  expect(rules).toBeGreaterThan(0)
  expect([...reads].filter((v) => v.startsWith('--ods-') && !manifest.has(v)), 'reads outside the token manifest').toEqual([])
  expect([...reads].filter((v) => v.startsWith('--_ods-') && !v.startsWith('--_ods-nx-')), 'private reads outside --_ods-nx-*').toEqual([])
  // Only the skins set --_ods-nx-*: no rule outside them in the built CSS declares one.
  const declared = [...css.matchAll(/([^{}]+)\{([^{}]*--_ods-nx-[\w-]+\s*:[^{}]*)\}/g)]
    .filter((m) => ![...cssClasses(m[1])].some((c) => skins.has(c)) && !/data-ods-variant=/.test(m[1]))
  expect(declared.map((m) => m[1].trim()), 'rules outside the skins that set --_ods-nx-*').toEqual([])
})
