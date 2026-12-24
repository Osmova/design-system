import {
  INK_COLORS as INK_COLOR_NAMES,
  SHADCN_ACCENTS as SHADCN_ACCENT_NAMES,
  SHADCN_BASE_COLORS as SHADCN_BASE_COLOR_NAMES,
  resolveOptions,
  type CanonicalVariantName,
  type InkColor,
  type LegacyVariantName,
  type ShadcnAccent,
  type ShadcnBaseColor,
} from '@osmova/design-system'

export type { InkColor, ShadcnBaseColor }
export type ShadcnAccentColor = ShadcnAccent
export type CanonicalDesignSystemVariantName = CanonicalVariantName
export type LegacyDesignSystemVariantName = LegacyVariantName
export type BuiltInDesignSystemVariantName = CanonicalDesignSystemVariantName | LegacyDesignSystemVariantName

// Built-ins are typed narrowly while still accepting variants registered by
// external projects. `(string & {})` keeps literal autocompletion.
export type DesignSystemVariantName = BuiltInDesignSystemVariantName | (string & {})

export interface DesignSystemVariant {
  name: DesignSystemVariantName
  label: string
  description?: string
  cssClass: string
}

export interface QuasarDesignTheme {
  name: string
  label: string
  description?: string
  cssClass?: string
  variants: Record<string, DesignSystemVariant>
}

export const DEFAULT_THEME_NAME = 'default'

type Labelled<T extends readonly string[]> = {
  readonly [K in keyof T]: { readonly name: T[K]; readonly label: Capitalize<T[K]> }
}

function labelled<const T extends readonly string[]>(names: T): Labelled<T> {
  return names.map((name) => ({ name, label: name.charAt(0).toUpperCase() + name.slice(1) })) as unknown as Labelled<T>
}

export const SHADCN_BASE_COLORS = /* @__PURE__ */ labelled(SHADCN_BASE_COLOR_NAMES)

export function isShadcnBaseColor(value: unknown): value is ShadcnBaseColor {
  return SHADCN_BASE_COLORS.some((color) => color.name === value)
}

export const INK_COLORS = /* @__PURE__ */ labelled(INK_COLOR_NAMES)

export function isInkColor(value: unknown): value is InkColor {
  return INK_COLORS.some((color) => color.name === value)
}

// Optional brand accent over the shadcn base palette ('none' keeps the palette's own primary).
export const SHADCN_ACCENT_COLORS = /* @__PURE__ */ labelled(SHADCN_ACCENT_NAMES)

export function isShadcnAccentColor(value: unknown): value is ShadcnAccentColor {
  return SHADCN_ACCENT_COLORS.some((color) => color.name === value)
}

export const DESIGN_SYSTEM_VARIANTS = {
  default: {
    name: 'default',
    label: 'Osmova',
    description: 'Osmova’s electric blue, soft hairlines and crisp typography on white and anthracite surfaces.',
    cssClass: 'ods-variant-default',
  },
  win: {
    name: 'win',
    label: 'Win',
    description: 'Windows 11 baseline: WinUI surfaces, solid mica layers and restrained tonal color.',
    cssClass: 'ods-variant-win',
  },
  ink: {
    name: 'ink',
    label: 'Ink',
    description: 'A paper notebook on an e-reader: pen-drawn edges in charcoal, black or navy, washed selection, patterned roles and one red for danger.',
    cssClass: 'ods-variant-ink',
  },
  one: {
    name: 'one',
    label: 'One',
    description: 'One UI-inspired neutral blocks, calm blue accent, pill controls, and touch-friendly rhythm.',
    cssClass: 'ods-variant-one',
  },
  term: {
    name: 'term',
    label: 'Term',
    description: 'Opaque amber developer UI on warm cream or near-black panes, with hairline rules and monospace type.',
    cssClass: 'ods-variant-term',
  },
  shadcn: {
    name: 'shadcn',
    label: 'Shadcn',
    description: 'Opaque New York-inspired surfaces with five neutral base palettes.',
    cssClass: 'ods-variant-shadcn',
  },
  zen: {
    name: 'zen',
    label: 'Zen',
    description: 'Warm ivory surfaces, charcoal type and rare coral accents with gentle depth and a quiet reading mode.',
    cssClass: 'ods-variant-zen',
  },
  glass: {
    name: 'glass',
    label: 'Glass',
    description: 'Apple-inspired floating glass controls and bars, capsule and concentric shapes, and tint only for role fills and selection.',
    cssClass: 'ods-variant-glass',
  },
} as Record<CanonicalDesignSystemVariantName, DesignSystemVariant> & {
  fluent: DesignSystemVariant
  studio: DesignSystemVariant
  air: DesignSystemVariant
  feather: DesignSystemVariant
  mobile: DesignSystemVariant
  terminal: DesignSystemVariant
}

const LEGACY_VARIANT_NAMES: readonly LegacyDesignSystemVariantName[] = ['fluent', 'studio', 'air', 'feather', 'mobile', 'terminal']

for (const name of LEGACY_VARIANT_NAMES) {
  const canonical = DESIGN_SYSTEM_VARIANTS[resolveOptions({ variant: name }).variant as CanonicalDesignSystemVariantName]
  Object.defineProperty(DESIGN_SYSTEM_VARIANTS, name, {
    enumerable: false,
    configurable: false,
    value: { name, label: canonical.label, description: `Legacy alias for the ${canonical.name} variant.`, cssClass: canonical.cssClass },
  })
}

export const DEFAULT_THEME: QuasarDesignTheme = {
  name: DEFAULT_THEME_NAME,
  label: 'Default',
  description: 'Windows 11 focused Quasar 2 design language with Ink, One, Term, Shadcn, Zen, Osmova, and Glass variants.',
  variants: DESIGN_SYSTEM_VARIANTS,
}

export const DESIGN_SYSTEM_THEMES = {
  [DEFAULT_THEME.name]: DEFAULT_THEME,
} as const

export function isBuiltInDesignSystemVariantName(value: unknown): value is BuiltInDesignSystemVariantName {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(DESIGN_SYSTEM_VARIANTS, value)
}

// Accepts any non-empty string so external projects can register variants;
// the runtime falls back to the default only for empty/invalid input.
export function isDesignSystemVariantName(value: unknown): value is DesignSystemVariantName {
  return typeof value === 'string' && value.length > 0
}
