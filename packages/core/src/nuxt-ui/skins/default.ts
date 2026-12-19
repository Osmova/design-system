import type { NuxtUiSkin } from '../index.js'

// Default variant skin (lane NX-default). Variable-first: unprefixed classes read
// `--_ods-nx-<component>-<property>` with Nuxt UI's own value as fallback; `default.css` sets the
// variables under [data-ods-variant=default]. Class strings stay literal: Tailwind scans this file.

export const defaultSkin: NuxtUiSkin = {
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

export default defaultSkin
