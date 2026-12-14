// Variant and palette cases the browser gate runs, derived from the compiled token CSS.
export const VARIANTS = ['win', 'ink', 'one', 'term', 'shadcn', 'zen', 'default', 'glass']
export const PALETTE_ATTRS = ['data-ods-ink', 'data-ods-shadcn-base-color', 'data-ods-shadcn-accent']
// The derived list must equal this one, so a palette dropped from the token CSS fails the gate.
export const PINNED_CASES = [
  'win', 'ink', 'one', 'term', 'shadcn', 'zen', 'default', 'glass', 'ink/black', 'ink/navy',
  'shadcn/blue', 'shadcn/gray', 'shadcn/gray/blue', 'shadcn/slate', 'shadcn/slate/blue',
  'shadcn/stone', 'shadcn/stone/blue', 'shadcn/zinc', 'shadcn/zinc/blue',
]

export const scanPalettes = (css) => Object.fromEntries(PALETTE_ATTRS.map((name) => [name,
  [...new Set([...css.matchAll(new RegExp(`\\[\\s*${name}\\s*=\\s*(["']?)([\\w-]+)\\1\\s*\\]`, 'g'))].map((m) => m[2]))].sort()]))

export function paletteCases(values) {
  const accents = [null, ...values['data-ods-shadcn-accent']]
  return [
    ...VARIANTS.map((variant) => ({ variant, attrs: {} })),
    ...values['data-ods-ink'].map((ink) => ({ variant: 'ink', attrs: { 'data-ods-ink': ink } })),
    ...[null, ...values['data-ods-shadcn-base-color']].flatMap((base) => accents.map((accent) => ({
      variant: 'shadcn',
      attrs: Object.fromEntries([['data-ods-shadcn-base-color', base], ['data-ods-shadcn-accent', accent]].filter(([, v]) => v)),
    }))).filter((c) => Object.keys(c.attrs).length),
  ].map((c) => ({ ...c, label: [c.variant, ...Object.values(c.attrs)].join('/') }))
}
