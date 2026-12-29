import { VARIANTS } from '../runtime/controller.js'
import type { CanonicalVariantName } from '../runtime/types.js'
import { ODS_TAILWIND_KEYS } from './theme-keys.js'

export { ODS_TAILWIND_KEYS }

type Classes = string | string[]

/** One Nuxt UI component's theme as a skin writes it; `defaultVariants` stay consumer-owned. */
export interface NuxtUiComponentSkin {
  base?: Classes
  slots?: Record<string, Classes>
  variants?: Record<string, Record<string, Classes | Record<string, Classes>>>
  compoundVariants?: Array<Record<string, unknown>>
  compoundSlots?: Array<Record<string, unknown>>
}

/** Plain `ui` data for one variant; its classes read variables its `.css` sets in that variant. */
export interface NuxtUiSkin {
  variant: CanonicalVariantName
  ui: Record<string, NuxtUiComponentSkin>
}

export interface NuxtUiComponentConfig extends NuxtUiComponentSkin {
  defaultVariants?: Record<string, unknown>
}

export interface OdsTwMergeConfig {
  extend: { theme: Record<string, string[]> }
}

/** Registers every ODS Tailwind theme key, so `text-ods-body` (size) survives a later colour. */
export const odsTwMergeConfig: OdsTwMergeConfig = {
  extend: { theme: Object.fromEntries(Object.entries(ODS_TAILWIND_KEYS).map(([group, keys]) => [group, [...keys]])) },
}

const COMPONENT_KEYS = ['base', 'slots', 'variants', 'compoundVariants', 'compoundSlots', 'defaultVariants']
const UNSAFE_KEYS = ['__proto__', 'constructor', 'prototype']

/**
 * Builds `appConfig.ui` from skins: slot and variant classes are concatenated in canonical variant
 * order (Nuxt UI's own theme comes first through its `extend`), compound variants and slots are appended,
 * and `ui` (the app's own config) is merged last the same way. Only `ui` may set `defaultVariants`.
 */
export function mergeSkins(skins: readonly NuxtUiSkin[], ui: Record<string, unknown> = {}): Record<string, unknown> {
  const order = VARIANTS as readonly string[]
  const seen = new Set<string>()
  for (const skin of skins) {
    if (!order.includes(skin.variant)) throw new Error(`[osmova-design-system] unknown skin variant "${skin.variant}"`)
    if (seen.has(skin.variant)) throw new Error(`[osmova-design-system] skin "${skin.variant}" given twice`)
    seen.add(skin.variant)
  }
  for (const skin of skins) assertSafe(skin.ui, skin.variant)
  assertSafe(ui, 'ui')
  const sorted = [...skins].sort((a, b) => order.indexOf(a.variant) - order.indexOf(b.variant))
  const result = dict<unknown>()
  for (const skin of sorted) {
    for (const [name, config] of Object.entries(skin.ui)) {
      if (config && 'defaultVariants' in config) {
        throw new Error(`[osmova-design-system] skin "${skin.variant}" sets ${name}.defaultVariants`)
      }
      result[name] = mergeComponent(own(result, name) as NuxtUiComponentConfig | undefined, config, `${skin.variant}.${name}`)
    }
  }
  for (const [name, value] of Object.entries(ui)) {
    if (name === 'tv') continue
    const skinned = own(result, name) as NuxtUiComponentConfig | undefined
    result[name] = skinned ? mergeComponent(skinned, value as NuxtUiComponentConfig, name) : value
  }
  result.tv = withTwMerge(ui.tv as Record<string, unknown> | undefined)
  return result
}

function mergeComponent(into: NuxtUiComponentConfig | undefined, add: NuxtUiComponentConfig, at: string): NuxtUiComponentConfig {
  if (!add || typeof add !== 'object') throw new Error(`[osmova-design-system] ${at} is not a component config`)
  const unknown = Object.keys(add).filter((key) => !COMPONENT_KEYS.includes(key))
  if (unknown.length) throw new Error(`[osmova-design-system] ${at} has unknown keys: ${unknown.join(', ')}`)
  const out = dict(into as Record<string, unknown>) as NuxtUiComponentConfig
  if (add.base !== undefined) out.base = join(out.base, add.base)
  if (add.slots) out.slots = concatSlots(out.slots, add.slots)
  if (add.variants) {
    const variants = dict(out.variants)
    for (const [key, values] of Object.entries(add.variants)) {
      const merged = dict(own(variants, key))
      for (const [value, classes] of Object.entries(values)) merged[value] = concatValue(own(merged, value), classes)
      variants[key] = merged
    }
    out.variants = variants
  }
  if (add.compoundVariants) out.compoundVariants = [...(out.compoundVariants ?? []), ...add.compoundVariants]
  if (add.compoundSlots) out.compoundSlots = [...(out.compoundSlots ?? []), ...add.compoundSlots]
  if (add.defaultVariants) out.defaultVariants = Object.assign(dict(out.defaultVariants), add.defaultVariants)
  return out
}

// A string variant value applies to the `base` slot in tailwind-variants.
function concatValue(into: Classes | Record<string, Classes> | undefined, add: Classes | Record<string, Classes>) {
  if (into === undefined) return typeof add === 'object' && !Array.isArray(add) ? concatSlots(undefined, add) : join(undefined, add)
  const isSlots = (v: unknown): v is Record<string, Classes> => typeof v === 'object' && !Array.isArray(v)
  if (!isSlots(into) && !isSlots(add)) return join(into, add)
  return concatSlots(isSlots(into) ? into : { base: into }, isSlots(add) ? add : { base: add })
}

function concatSlots(into: Record<string, Classes> | undefined, add: Record<string, Classes>): Record<string, string> {
  const out = dict<string>()
  for (const [slot, classes] of Object.entries(into ?? {})) out[slot] = join(undefined, classes)
  for (const [slot, classes] of Object.entries(add)) out[slot] = join(own(out, slot), classes)
  return out
}

function join(a: Classes | undefined, b: Classes): string {
  return [a, b].flat().filter((c): c is string => typeof c === 'string' && c.trim() !== '').map((c) => c.trim()).join(' ')
}

function withTwMerge(tv: Record<string, unknown> = {}): Record<string, unknown> {
  const config = (tv.twMergeConfig ?? {}) as { extend?: { theme?: Record<string, string[]> } }
  const theme = dict(config.extend?.theme)
  for (const [group, keys] of Object.entries(odsTwMergeConfig.extend.theme)) theme[group] = [...(own(theme, group) ?? []), ...keys]
  const extend = Object.assign(dict(config.extend), { theme })
  return Object.assign(dict(tv), { twMergeConfig: Object.assign(dict(config as Record<string, unknown>), { extend }) })
}

// Null-prototype copy: whatever key it receives stays an own key, never a prototype.
function dict<T>(source?: Record<string, T>): Record<string, T> {
  return Object.assign(Object.create(null) as Record<string, T>, source)
}

function own<T>(record: Record<string, T> | undefined, key: string): T | undefined {
  return record && Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined
}

// JSON input can carry `__proto__` as an own key; with its kin it is refused at every depth, so
// no assignment below can reach a prototype.
function assertSafe(value: unknown, at: string, seen = new WeakSet<object>()): void {
  if (!value || typeof value !== 'object' || seen.has(value)) return
  seen.add(value)
  for (const key of Object.keys(value)) {
    if (UNSAFE_KEYS.includes(key)) throw new Error(`[osmova-design-system] ${at} has the unsafe key "${key}"`)
    assertSafe((value as Record<string, unknown>)[key], `${at}.${key}`, seen)
  }
}
