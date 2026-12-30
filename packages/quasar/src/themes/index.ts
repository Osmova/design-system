export type CanonicalDesignSystemVariantName = 'win' | 'ink' | 'one' | 'term' | 'shadcn' | 'zen' | 'default' | 'glass'
export type LegacyDesignSystemVariantName = 'fluent' | 'studio' | 'air' | 'feather' | 'mobile' | 'terminal'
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

export const SHADCN_BASE_COLORS = [
  { name: 'neutral', label: 'Neutral' },
  { name: 'gray', label: 'Gray' },
  { name: 'zinc', label: 'Zinc' },
  { name: 'stone', label: 'Stone' },
  { name: 'slate', label: 'Slate' },
] as const

export type ShadcnBaseColor = (typeof SHADCN_BASE_COLORS)[number]['name']

export function isShadcnBaseColor(value: unknown): value is ShadcnBaseColor {
  return SHADCN_BASE_COLORS.some((color) => color.name === value)
}

export const INK_COLORS = [
  { name: 'charcoal', label: 'Charcoal' },
  { name: 'black', label: 'Black' },
  { name: 'navy', label: 'Navy' },
] as const

export type InkColor = (typeof INK_COLORS)[number]['name']

export function isInkColor(value: unknown): value is InkColor {
  return INK_COLORS.some((color) => color.name === value)
}

// Colours of the zen variant; its shapes, relief and states do not depend on them.
export const ZEN_PALETTES = [
  { name: 'calm', label: 'Calm' },
] as const

export type ZenPalette = (typeof ZEN_PALETTES)[number]['name']

export function isZenPalette(value: unknown): value is ZenPalette {
  return ZEN_PALETTES.some((palette) => palette.name === value)
}

// Optional brand accent over the shadcn base palette ('none' keeps the palette's own primary).
export const SHADCN_ACCENT_COLORS = [
  { name: 'none', label: 'None' },
  { name: 'blue', label: 'Blue' },
] as const

export type ShadcnAccentColor = (typeof SHADCN_ACCENT_COLORS)[number]['name']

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
    description: 'Raised and sunken shapes on soft neutrals, a slate-blue main colour, a powder rose for what is chosen, and a quiet reading mode.',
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

const LEGACY_VARIANT_ALIASES = {
  fluent: {
    name: 'fluent',
    label: 'Win',
    description: 'Legacy alias for the win variant.',
    cssClass: 'ods-variant-win',
  },
  studio: {
    name: 'studio',
    label: 'Win',
    description: 'Legacy alias for the win variant.',
    cssClass: 'ods-variant-win',
  },
  air: {
    name: 'air',
    label: 'Win',
    description: 'Legacy alias for the win variant.',
    cssClass: 'ods-variant-win',
  },
  feather: {
    name: 'feather',
    label: 'Ink',
    description: 'Legacy alias for the ink variant.',
    cssClass: 'ods-variant-ink',
  },
  mobile: {
    name: 'mobile',
    label: 'One',
    description: 'Legacy alias for the one variant.',
    cssClass: 'ods-variant-one',
  },
  terminal: {
    name: 'terminal',
    label: 'Term',
    description: 'Legacy alias for the term variant.',
    cssClass: 'ods-variant-term',
  },
} satisfies Record<LegacyDesignSystemVariantName, DesignSystemVariant>

for (const [name, variant] of Object.entries(LEGACY_VARIANT_ALIASES)) {
  Object.defineProperty(DESIGN_SYSTEM_VARIANTS, name, {
    enumerable: false,
    configurable: false,
    value: variant,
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
  return value === 'win' || value === 'fluent' || value === 'ink' || value === 'one' || value === 'term' || value === 'shadcn'
    || value === 'zen' || value === 'default' || value === 'glass'
    || value === 'studio' || value === 'air' || value === 'feather'
    || value === 'mobile' || value === 'terminal'
}

// Accepts any non-empty string so external projects can register variants;
// the runtime falls back to the default only for empty/invalid input.
export function isDesignSystemVariantName(value: unknown): value is DesignSystemVariantName {
  return typeof value === 'string' && value.length > 0
}
