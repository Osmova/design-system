import type { NuxtUiSkin } from '@osmova/design-system/nuxt-ui'

// N1 prototype (P5a): variable-first classes whose fallback is Nuxt UI's own value, so a variant
// without this skin's variables renders as Nuxt UI does. One prefixed class shows the other path.
// Class strings stay literal: Tailwind finds them by scanning this file.

export const prototypeDefault: NuxtUiSkin = {
  variant: 'default',
  ui: {
    button: {
      slots: { base: 'ods-default:shadow-ods-xs' },
      variants: {
        size: {
          sm: { base: 'h-[var(--_ods-nx-button-h-sm,auto)] px-[var(--_ods-nx-button-px,--spacing(2.5))]' },
          md: { base: 'h-[var(--_ods-nx-button-h-md,auto)] px-[var(--_ods-nx-button-px,--spacing(2.5))]' },
          lg: { base: 'h-[var(--_ods-nx-button-h-lg,auto)] px-[var(--_ods-nx-button-px,--spacing(3))]' },
        },
      },
      compoundVariants: [{
        color: 'primary',
        variant: 'solid',
        class: [
          'bg-[color:var(--_ods-nx-button-primary-fill,var(--ui-primary))]',
          'hover:bg-[color:var(--_ods-nx-button-primary-fill-hover,color-mix(in_oklab,var(--ui-primary)_75%,transparent))]',
          'active:bg-[color:var(--_ods-nx-button-primary-fill-pressed,color-mix(in_oklab,var(--ui-primary)_75%,transparent))]',
          'disabled:bg-[color:var(--_ods-nx-button-primary-fill,var(--ui-primary))]',
          'aria-disabled:bg-[color:var(--_ods-nx-button-primary-fill,var(--ui-primary))]',
          'text-[color:var(--_ods-nx-button-primary-text,var(--ui-text-inverted))]',
        ].join(' '),
      }],
    },
    input: {
      slots: { base: 'rounded-[var(--_ods-nx-field-radius,calc(var(--ui-radius)*1.5))]' },
      variants: { size: { md: { base: 'h-[var(--_ods-nx-field-h-md,auto)]' } } },
    },
  },
}
