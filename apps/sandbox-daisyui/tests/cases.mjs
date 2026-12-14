// Variant and palette cases the browser gate runs, derived from the compiled token CSS.
export const VARIANTS = ['win', 'ink', 'one', 'term', 'shadcn', 'zen', 'default', 'glass']
export const PALETTE_ATTRS = ['data-ods-ink', 'data-ods-shadcn-base-color', 'data-ods-shadcn-accent']

export const scanPalettes = (css) => Object.fromEntries(PALETTE_ATTRS.map((name) => [name,
  [...new Set([...css.matchAll(new RegExp(`\\[${name}=(["']?)([\\w-]+)\\1\\]`, 'g'))].map((m) => m[2]))].sort()]))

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
