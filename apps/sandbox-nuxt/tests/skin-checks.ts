// Skin-layer checks used by skins.spec.ts (on the shipped skins) and checks.spec.ts (on planted faults).
import type { NuxtUiSkin } from '@osmova/design-system/nuxt-ui'

function* strings(value: unknown): Generator<string> {
  if (typeof value === 'string') yield value
  else if (Array.isArray(value)) for (const v of value) yield* strings(v)
  else if (value && typeof value === 'object') for (const v of Object.values(value)) yield* strings(v)
}
export const split = (s: string) => s.split(/\s+/).filter(Boolean)
/** Every class a skin sets (slot, variant and compound classes; not compound conditions). */
export const skinClasses = (ui: Record<string, any>) => Object.values(ui).flatMap((c) => [c.base, c.slots, c.variants, ...(c.compoundVariants ?? []).map((v: any) => v.class ?? v.className)])
  .flatMap((v) => [...strings(v)]).flatMap(split)

/** Class names in a compiled stylesheet's selectors, unescaped. */
export function cssClasses(css: string) {
  const decodeClass = (s: string) => s.replace(/\\([0-9a-fA-F]{1,6}) ?|\\(.)/g, (_, hex, ch) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : ch))
  const out = new Set<string>()
  for (const m of css.matchAll(/\.((?:\\[0-9a-fA-F]{1,6} ?|\\.|[\w-])+)/g)) out.add(decodeClass(m[1]))
  return out
}

export interface CssRule { chain: string[], decls: Array<[string, string]> }

/**
 * Every block of a stylesheet with its declarations and the preludes it sits in (selectors and
 * at-rules, outermost first), so nested rules keep their parent selectors. Comments are dropped;
 * strings, escapes and parentheses are respected.
 */
export function cssRules(source: string): CssRule[] {
  const out: CssRule[] = []
  const open: Array<CssRule & { prelude: string }> = []
  let buf = ''
  let parens = 0
  let quote = ''
  const flush = () => {
    const i = buf.indexOf(':')
    if (open.length && i > 0 && buf.trim()) open[open.length - 1].decls.push([buf.slice(0, i).trim(), buf.slice(i + 1).trim()])
    buf = ''
  }
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '')
  for (let i = 0; i < css.length; i++) {
    const ch = css[i]
    if (ch === '\\') { buf += ch + (css[++i] ?? ''); continue }
    if (quote) { buf += ch; if (ch === quote) quote = ''; continue }
    if (ch === '"' || ch === "'") { quote = ch; buf += ch; continue }
    if (ch === '(') parens++
    if (ch === ')' && parens > 0) parens--
    if (parens > 0) { buf += ch; continue }
    if (ch === '{') {
      const prelude = buf.trim()
      open.push({ prelude, chain: [...open.map((b) => b.prelude), prelude], decls: [] })
      buf = ''
    } else if (ch === ';') flush()
    else if (ch === '}') {
      flush()
      const block = open.pop()
      if (block) out.push({ chain: block.chain, decls: block.decls })
    } else buf += ch
  }
  return out
}

/** Custom property names a CSS value reads, after any whitespace (`var( --x)`, `var(\n--x)`). */
export const varReads = (value: string) => [...value.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1])

/**
 * Token names the compiled skin rules read: rules whose selector chain holds a skin class, and the
 * skins' variable scopes (rules that set a --_ods-nx-* name), wherever Tailwind put them.
 */
export function compiledReads(css: string, skins: ReadonlySet<string>, skinCss: readonly string[]) {
  const reads = new Set<string>()
  let rules = 0
  let scopes = 0
  for (const rule of cssRules(css)) {
    const skinRule = [...cssClasses(rule.chain.join(' '))].some((c) => skins.has(c))
    const scope = rule.decls.some(([p]) => p.startsWith('--_ods-nx-'))
    if (!skinRule && !scope) continue
    if (skinRule) rules++
    else scopes++
    for (const [, value] of rule.decls) for (const name of varReads(value)) reads.add(name)
  }
  for (const text of skinCss) for (const rule of cssRules(text)) for (const [, value] of rule.decls) for (const name of varReads(value)) reads.add(name)
  return { reads, rules, scopes }
}

export interface CoexistTools {
  tv: (config: any) => any
  mergeSkins: (skins: readonly NuxtUiSkin[]) => Record<string, any>
  theme: (file: string) => Promise<any>
}

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
const prop = (value: string) => (['true', 'false'].includes(value) ? value === 'true' : value)

/**
 * Every combination of the variant values the skins touch (set or use in a compound), others at their
 * defaults. A key without a default can also be absent, and a boolean defined only as `true` also
 * renders `false` (Input's `highlight`): those states are renderings too.
 */
function combinations(theme: any, configs: any[]) {
  const keys = new Set(configs.flatMap((c) => [...Object.keys(c.variants ?? {}),
    ...(c.compoundVariants ?? []).flatMap((v: any) => Object.keys(v).filter((k) => k !== 'class' && k !== 'className'))]))
  let out: Array<Record<string, unknown>> = [{ ...theme.defaultVariants }]
  for (const key of keys) {
    const values: unknown[] = [...new Set([...Object.keys(theme.variants?.[key] ?? {}), ...configs.flatMap((c) => Object.keys(c.variants?.[key] ?? {}))])].map(prop)
    if (values.includes(true) && !values.includes(false)) values.push(false)
    if (theme.defaultVariants?.[key] === undefined) values.push(undefined)
    out = out.flatMap((p) => values.map((v) => {
      const next = { ...p, [key]: v }
      if (v === undefined) delete next[key]
      return next
    }))
  }
  return out
}

/** Slot -> classes of one rendering (a slotless component renders `base`). */
const render = (component: any, props: Record<string, unknown>) => {
  const r = component(props)
  if (typeof r === 'string') return { base: r }
  const slots: Record<string, string> = typeof r === 'function' ? { base: r() ?? '' } : Object.fromEntries(Object.entries(r).map(([s, fn]) => [s, (fn as () => string)() ?? '']))
  return slots
}

/**
 * Classes a skin keeps when it is merged alone that merging all `skins` erases, compared slot by slot
 * on every combination of the variant values the skins touch, each built like Nuxt UI builds it
 * (`tv({ extend: tv(theme), ...appConfig.ui[name] })`) from the merged config.
 */
export async function coexistence(skins: readonly NuxtUiSkin[], { tv, mergeSkins, theme }: CoexistTools) {
  const erased: string[] = []
  let checked = 0
  let renders = 0
  const together = mergeSkins(skins)
  const alone = skins.map((s) => mergeSkins([s]))
  for (const name of new Set(skins.flatMap((s) => Object.keys(s.ui)))) {
    const base = await theme(kebab(name))
    const build = (ui: Record<string, any>) => tv({ extend: tv(base), ...ui[name] })
    const all = build(together)
    const own = skins.map((s, i) => (s.ui[name] ? { skin: s, component: build(alone[i]), mine: new Set(skinClasses({ [name]: s.ui[name] })) } : null))
    for (const props of combinations(base, skins.map((s) => s.ui[name]).filter(Boolean))) {
      const merged = Object.fromEntries(Object.entries(render(all, props)).map(([s, c]) => [s, new Set(split(c))]))
      for (const o of own) {
        if (!o) continue
        for (const [slot, classes] of Object.entries(render(o.component, props))) {
          for (const c of split(classes)) {
            if (!o.mine.has(c)) continue
            checked++
            if (!merged[slot]?.has(c)) erased.push(`${o.skin.variant} ${name}.${slot} ${JSON.stringify(props)}: ${c} is erased by another skin`)
          }
        }
      }
      renders++
    }
  }
  return { erased, checked, renders }
}
