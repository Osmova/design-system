import type { NuxtUiSkin } from '../index.js'
import { ROLE_COLORS, roleVariants } from './roles.js'

// Default variant skin (lane NX-default). Variable-first: unprefixed classes read
// `--_ods-nx-<component>-<property>` with Nuxt UI's own value as fallback; `default.css` sets the
// variables under [data-ods-variant=default]. Class strings stay literal: Tailwind scans this file.
// Paint that depends on a part's colour reads the role bindings of `roles.ts`.

const ROLES = [...ROLE_COLORS]

// Focus halo: Nuxt UI's 3px outline at a quarter of the colour becomes the ODS ring spread and paint.
const FOCUS = 'outline-[color:var(--_ods-nx-focus-paint,color-mix(in_oklab,var(--_ods-nx-role-line)_25%,transparent))] focus-visible:outline-[length:var(--_ods-nx-focus-width,3px)]'
const FOCUS_EDGE = 'focus-visible:ring-[color:var(--_ods-nx-focus-edge,var(--_ods-nx-role-line))]'

// Outlined field frame shared by Input, Textarea and the Select trigger.
const FIELD_FRAME = 'bg-[color:var(--_ods-nx-field-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-field-stroke,var(--ui-border-accented))] shadow-[var(--_ods-nx-field-shadow,0_0_#0000)] disabled:bg-[color:var(--_ods-nx-field-bg-disabled,var(--ui-bg))]'
// Read-only text fields swap the ring for a dashed edge (a disabled field is read-only too: excluded).
const FIELD_READONLY = 'read-only:not-disabled:ring-[length:var(--_ods-nx-field-readonly-ring,1px)] read-only:not-disabled:border-[length:var(--_ods-nx-field-readonly-border,0px)] read-only:not-disabled:[border-style:var(--_ods-nx-field-readonly-style,solid)] read-only:not-disabled:border-[color:var(--_ods-nx-field-readonly-stroke,currentColor)]'
const FIELD_INVALID = 'ring-[color:var(--_ods-nx-field-invalid-stroke,var(--ui-error))] shadow-[var(--_ods-nx-field-invalid-halo,0_0_#0000)]'

const DISABLED = 'opacity-[var(--_ods-nx-disabled-opacity,0.75)]'

// Checkbox and radio box: control stroke, role fill once checked, the shared focus halo.
const CHECK_BASE = 'ring-[color:var(--_ods-nx-check-stroke,var(--ui-border-accented))] not-focus-visible:data-[state=checked]:ring-[color:var(--_ods-nx-check-stroke-on,var(--ui-border-accented))]'
const CHECK_LABEL = 'font-[number:var(--_ods-nx-check-label-weight,500)] text-[color:var(--_ods-nx-check-label-text,var(--ui-text))]'

export const defaultSkin: NuxtUiSkin = {
  variant: 'default',
  ui: {
    button: {
      slots: {
        base: 'rounded-[var(--_ods-nx-button-radius,calc(var(--ui-radius)*1.5))] disabled:opacity-[var(--_ods-nx-button-disabled-opacity,0.75)] aria-disabled:opacity-[var(--_ods-nx-button-disabled-opacity,0.75)]',
      },
      variants: {
        color: roleVariants(),
        size: {
          xs: {
            base: 'h-[var(--_ods-nx-button-h-xs,auto)] px-[var(--_ods-nx-button-px-dense,--spacing(2))] gap-[var(--_ods-nx-button-gap-dense,--spacing(1))]',
            leadingIcon: 'size-[var(--_ods-nx-button-icon-dense,--spacing(4))]',
            trailingIcon: 'size-[var(--_ods-nx-button-icon-dense,--spacing(4))]',
          },
          sm: {
            base: 'h-[var(--_ods-nx-button-h-sm,auto)] px-[var(--_ods-nx-button-px-dense,--spacing(2.5))] gap-[var(--_ods-nx-button-gap-dense,--spacing(1.5))]',
            leadingIcon: 'size-[var(--_ods-nx-button-icon-dense,--spacing(4))]',
            trailingIcon: 'size-[var(--_ods-nx-button-icon-dense,--spacing(4))]',
          },
          md: {
            base: 'h-[var(--_ods-nx-button-h-md,auto)] px-[var(--_ods-nx-button-px,--spacing(2.5))] gap-[var(--_ods-nx-button-gap,--spacing(1.5))]',
            leadingIcon: 'size-[var(--_ods-nx-button-icon,--spacing(5))]',
            trailingIcon: 'size-[var(--_ods-nx-button-icon,--spacing(5))]',
          },
          lg: {
            base: 'h-[var(--_ods-nx-button-h-lg,auto)] px-[var(--_ods-nx-button-px,--spacing(3))] gap-[var(--_ods-nx-button-gap,--spacing(2))]',
            leadingIcon: 'size-[var(--_ods-nx-button-icon,--spacing(5))]',
            trailingIcon: 'size-[var(--_ods-nx-button-icon,--spacing(5))]',
          },
          xl: {
            base: 'h-[var(--_ods-nx-button-h-xl,auto)] px-[var(--_ods-nx-button-px,--spacing(3))] gap-[var(--_ods-nx-button-gap,--spacing(2))]',
            leadingIcon: 'size-[var(--_ods-nx-button-icon,--spacing(6))]',
            trailingIcon: 'size-[var(--_ods-nx-button-icon,--spacing(6))]',
          },
        },
      },
      compoundVariants: [
        { variant: ['solid', 'outline', 'soft', 'subtle', 'ghost', 'link'], class: FOCUS },
        {
          color: ROLES,
          variant: 'solid',
          class: 'text-[color:var(--_ods-nx-button-solid-text,var(--ui-text-inverted))] bg-[color:var(--_ods-nx-button-solid-fill,var(--_ods-nx-role-ui))] hover:bg-[color:var(--_ods-nx-button-solid-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_75%,transparent))] active:bg-[color:var(--_ods-nx-button-solid-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_75%,transparent))] disabled:bg-[color:var(--_ods-nx-button-solid-fill,var(--_ods-nx-role-ui))] aria-disabled:bg-[color:var(--_ods-nx-button-solid-fill,var(--_ods-nx-role-ui))]',
        },
        {
          color: ROLES,
          variant: 'outline',
          class: `text-[color:var(--_ods-nx-button-tint-text,var(--_ods-nx-role-ui))] bg-[color:var(--_ods-nx-button-outline-fill,transparent)] ring-[color:var(--_ods-nx-button-outline-stroke,color-mix(in_oklab,var(--_ods-nx-role-ui)_50%,transparent))] hover:bg-[color:var(--_ods-nx-button-outline-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] active:bg-[color:var(--_ods-nx-button-outline-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] disabled:bg-[color:var(--_ods-nx-button-outline-fill,transparent)] aria-disabled:bg-[color:var(--_ods-nx-button-outline-fill,transparent)] ${FOCUS_EDGE}`,
        },
        {
          color: ROLES,
          variant: 'soft',
          class: 'text-[color:var(--_ods-nx-button-tint-text,var(--_ods-nx-role-ui))] bg-[color:var(--_ods-nx-button-soft-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] hover:bg-[color:var(--_ods-nx-button-soft-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_15%,transparent))] active:bg-[color:var(--_ods-nx-button-soft-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_15%,transparent))] disabled:bg-[color:var(--_ods-nx-button-soft-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] aria-disabled:bg-[color:var(--_ods-nx-button-soft-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))]',
        },
        {
          color: ROLES,
          variant: 'ghost',
          class: 'text-[color:var(--_ods-nx-button-tint-text,var(--_ods-nx-role-ui))] hover:bg-[color:var(--_ods-nx-button-ghost-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] active:bg-[color:var(--_ods-nx-button-ghost-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))]',
        },
        { color: ROLES, variant: 'link', class: 'text-[color:var(--_ods-nx-button-tint-text,var(--_ods-nx-role-ui))]' },
        // Neutral solid and outline share the control frame, like the native and Quasar neutral button.
        {
          color: 'neutral',
          variant: 'solid',
          class: 'text-[color:var(--_ods-nx-button-neutral-text,var(--ui-text-inverted))] bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] hover:bg-[color:var(--_ods-nx-button-neutral-hover,color-mix(in_oklab,var(--ui-bg-inverted)_90%,transparent))] active:bg-[color:var(--_ods-nx-button-neutral-pressed,color-mix(in_oklab,var(--ui-bg-inverted)_90%,transparent))] disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] aria-disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] border-[length:var(--_ods-nx-button-neutral-border,0px)] border-[color:var(--_ods-nx-button-neutral-stroke,currentColor)]',
        },
        {
          color: 'neutral',
          variant: 'outline',
          class: `text-[color:var(--_ods-nx-button-neutral-text,var(--ui-text))] bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg))] ring-[color:var(--_ods-nx-button-neutral-stroke,var(--ui-border-accented))] hover:bg-[color:var(--_ods-nx-button-neutral-hover,var(--ui-bg-elevated))] active:bg-[color:var(--_ods-nx-button-neutral-pressed,var(--ui-bg-elevated))] disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg))] aria-disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg))] ${FOCUS_EDGE}`,
        },
      ],
    },
    formField: {
      slots: {
        label: 'text-[length:var(--_ods-nx-field-label-size,1em)] font-[number:var(--_ods-nx-field-label-weight,500)] text-[color:var(--_ods-nx-field-label-text,var(--ui-text))]',
        container: 'mt-[var(--_ods-nx-field-label-gap,--spacing(1))]',
        description: 'text-[color:var(--_ods-nx-field-description-text,var(--ui-text-muted))]',
        error: 'mt-[var(--_ods-nx-field-help-gap,--spacing(2))] text-[length:var(--_ods-nx-field-error-size,1em)] text-[color:var(--_ods-nx-field-error-text,var(--ui-error))]',
        help: 'mt-[var(--_ods-nx-field-help-gap,--spacing(2))] text-[length:var(--_ods-nx-field-hint-size,1em)] text-[color:var(--_ods-nx-field-description-text,var(--ui-text-muted))]',
      },
    },
    input: {
      slots: {
        base: 'rounded-[var(--_ods-nx-field-radius,calc(var(--ui-radius)*1.5))] placeholder:text-[color:var(--_ods-nx-field-placeholder,var(--ui-text-dimmed))]',
      },
      variants: {
        color: roleVariants(),
        variant: { outline: `${FIELD_FRAME} ${FIELD_READONLY} text-[color:var(--_ods-nx-field-text,var(--ui-text-highlighted))]` },
        size: {
          sm: { base: 'h-[var(--_ods-nx-field-h-sm,auto)] px-[var(--_ods-nx-field-px,--spacing(2.5))]' },
          md: { base: 'h-[var(--_ods-nx-field-h-md,auto)] px-[var(--_ods-nx-field-px,--spacing(2.5))]' },
          lg: { base: 'h-[var(--_ods-nx-field-h-lg,auto)] px-[var(--_ods-nx-field-px,--spacing(3))]' },
        },
      },
      compoundVariants: [
        { variant: ['outline', 'subtle', 'soft', 'ghost'], class: FOCUS },
        { variant: ['outline', 'subtle'], class: FOCUS_EDGE },
        { color: 'error', highlight: true, class: FIELD_INVALID },
      ],
    },
    textarea: {
      slots: {
        base: 'rounded-[var(--_ods-nx-field-radius,calc(var(--ui-radius)*1.5))] placeholder:text-[color:var(--_ods-nx-field-placeholder,var(--ui-text-dimmed))]',
      },
      variants: {
        color: roleVariants(),
        variant: { outline: `${FIELD_FRAME} ${FIELD_READONLY} text-[color:var(--_ods-nx-field-text,var(--ui-text-highlighted))]` },
        size: {
          sm: { base: 'px-[var(--_ods-nx-field-px,--spacing(2.5))]' },
          md: { base: 'px-[var(--_ods-nx-field-px,--spacing(2.5))]' },
          lg: { base: 'px-[var(--_ods-nx-field-px,--spacing(3))]' },
        },
      },
      compoundVariants: [
        { variant: ['outline', 'subtle', 'soft', 'ghost'], class: FOCUS },
        { variant: ['outline', 'subtle'], class: FOCUS_EDGE },
        { color: 'error', highlight: true, class: FIELD_INVALID },
      ],
    },
    // Tier 1 skins the trigger; the Reka listbox stays theme level until Tier 2 (architecture 4.8).
    select: {
      slots: { base: 'rounded-[var(--_ods-nx-field-radius,calc(var(--ui-radius)*1.5))]' },
      variants: {
        color: roleVariants(),
        variant: {
          outline: `${FIELD_FRAME} text-[color:var(--_ods-nx-field-text,var(--ui-text-highlighted))] hover:bg-[color:var(--_ods-nx-field-bg-hover,var(--ui-bg-elevated))]`,
        },
        size: {
          sm: { base: 'h-[var(--_ods-nx-field-h-sm,auto)] px-[var(--_ods-nx-field-px,--spacing(2.5))]' },
          md: { base: 'h-[var(--_ods-nx-field-h-md,auto)] px-[var(--_ods-nx-field-px,--spacing(2.5))]' },
          lg: { base: 'h-[var(--_ods-nx-field-h-lg,auto)] px-[var(--_ods-nx-field-px,--spacing(3))]' },
        },
      },
      compoundVariants: [
        { variant: ['outline', 'subtle', 'soft', 'ghost'], class: FOCUS },
        { variant: ['outline', 'subtle'], class: FOCUS_EDGE },
        { color: 'error', highlight: true, class: FIELD_INVALID },
      ],
    },
    checkbox: {
      slots: { base: `rounded-[var(--_ods-nx-check-radius,var(--ui-radius))] ${CHECK_BASE}`, label: CHECK_LABEL },
      variants: { color: roleVariants('root'), disabled: { true: { root: DISABLED } } },
      compoundVariants: [
        { variant: 'list', indicator: ['start', 'end'], class: { base: `${FOCUS} ${FOCUS_EDGE}` } },
        { color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-check-fill,var(--_ods-nx-role-ui))] text-[color:var(--_ods-nx-check-on,var(--ui-text-inverted))]' } },
      ],
    },
    radioGroup: {
      slots: { base: CHECK_BASE, label: CHECK_LABEL },
      variants: { color: roleVariants('root'), disabled: { true: { item: DISABLED } } },
      compoundVariants: [
        { variant: 'list', indicator: ['start', 'end'], class: { base: `${FOCUS} ${FOCUS_EDGE}` } },
        { color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-check-fill,var(--_ods-nx-role-ui))] after:bg-[color:var(--_ods-nx-check-on,var(--ui-bg))]' } },
      ],
    },
    switch: {
      slots: {
        base: 'data-[state=unchecked]:bg-[color:var(--_ods-nx-switch-track,var(--ui-bg-accented))]',
        thumb: 'bg-[color:var(--_ods-nx-switch-thumb,var(--ui-bg))] shadow-[var(--_ods-nx-switch-thumb-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))]',
        label: CHECK_LABEL,
      },
      variants: { color: roleVariants('root'), disabled: { true: { root: DISABLED } } },
      compoundVariants: [
        { color: [...ROLES, 'neutral'], class: { base: FOCUS } },
        {
          color: ROLES,
          class: {
            base: 'data-[state=checked]:bg-[color:var(--_ods-nx-switch-fill,var(--_ods-nx-role-ui))]',
            thumb: 'data-[state=checked]:bg-[color:var(--_ods-nx-switch-thumb-on,var(--ui-bg))]',
          },
        },
      ],
    },
    card: {
      slots: { root: 'rounded-[var(--_ods-nx-card-radius,calc(var(--ui-radius)*2))]' },
      variants: {
        variant: {
          outline: { root: 'bg-[color:var(--_ods-nx-card-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-card-stroke,var(--ui-border))] divide-[color:var(--_ods-nx-card-divider,var(--ui-border))] shadow-[var(--_ods-nx-card-shadow,0_0_#0000)]' },
        },
      },
    },
    badge: {
      variants: {
        color: roleVariants(),
        size: {
          md: { base: 'rounded-[var(--_ods-nx-badge-radius,calc(var(--ui-radius)*1.5))] min-h-[var(--_ods-nx-badge-min-h,auto)] p-[var(--_ods-nx-badge-padding,--spacing(1)_--spacing(2))]' },
        },
      },
      compoundVariants: [
        { color: ROLES, variant: 'solid', class: 'bg-[color:var(--_ods-nx-badge-fill,var(--_ods-nx-role-ui))] text-[color:var(--_ods-nx-badge-on,var(--ui-text-inverted))]' },
        { color: ROLES, variant: 'soft', class: 'bg-[color:var(--_ods-nx-badge-soft,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] text-[color:var(--_ods-nx-badge-tint,var(--_ods-nx-role-ui))]' },
        {
          color: 'neutral',
          variant: 'outline',
          class: 'bg-[color:var(--_ods-nx-badge-neutral-fill,var(--ui-bg))] text-[color:var(--_ods-nx-badge-neutral-text,var(--ui-text))] ring-[color:var(--_ods-nx-badge-neutral-stroke,var(--ui-border-accented))]',
        },
      ],
    },
    avatar: {
      variants: {
        color: {
          neutral: {
            root: 'bg-[color:var(--_ods-nx-avatar-bg,var(--ui-bg-elevated))]',
            fallback: 'text-[color:var(--_ods-nx-avatar-text,var(--ui-text-muted))]',
            icon: 'text-[color:var(--_ods-nx-avatar-text,var(--ui-text-muted))]',
          },
        },
      },
    },
    separator: {
      slots: { container: 'text-[color:var(--_ods-nx-separator-text,var(--ui-text))]' },
      variants: { color: { neutral: { border: 'border-[color:var(--_ods-nx-separator-stroke,var(--ui-border))]' } } },
    },
    alert: {
      slots: { root: 'rounded-[var(--_ods-nx-alert-radius,calc(var(--ui-radius)*2))]' },
      variants: { color: roleVariants() },
      compoundVariants: [
        { color: ROLES, variant: 'solid', class: 'bg-[color:var(--_ods-nx-alert-fill,var(--_ods-nx-role-ui))] text-[color:var(--_ods-nx-alert-on,var(--ui-text-inverted))]' },
        {
          color: ROLES,
          variant: 'subtle',
          class: 'bg-[color:var(--_ods-nx-alert-soft,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] text-[color:var(--_ods-nx-alert-tint,var(--_ods-nx-role-ui))] ring-[color:var(--_ods-nx-alert-stroke,color-mix(in_oklab,var(--_ods-nx-role-ui)_25%,transparent))]',
        },
      ],
    },
    progress: {
      slots: { base: 'bg-[color:var(--_ods-nx-progress-track,var(--ui-bg-accented))]' },
      variants: { color: roleVariants('root') },
      compoundVariants: [{ color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-progress-fill,var(--_ods-nx-role-ui))]' } }],
    },
    tooltip: {
      slots: {
        content: 'bg-[color:var(--_ods-nx-tooltip-bg,var(--ui-bg))] text-[color:var(--_ods-nx-tooltip-text,var(--ui-text-highlighted))] ring-[color:var(--_ods-nx-tooltip-stroke,var(--ui-border))] rounded-[var(--_ods-nx-tooltip-radius,var(--ui-radius))]',
      },
    },
    dropdownMenu: {
      slots: {
        content: 'bg-[color:var(--_ods-nx-menu-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-menu-stroke,var(--ui-border))] rounded-[var(--_ods-nx-menu-radius,calc(var(--ui-radius)*1.5))] shadow-[var(--_ods-nx-menu-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))]',
        group: 'p-[var(--_ods-nx-menu-padding,--spacing(1))]',
        item: 'before:rounded-[var(--_ods-nx-menu-item-radius,calc(var(--ui-radius)*1.5))] data-disabled:opacity-[var(--_ods-nx-disabled-opacity,0.75)]',
      },
      variants: {
        active: {
          false: { item: 'text-[color:var(--_ods-nx-menu-item-text,var(--ui-text))] data-highlighted:before:bg-[color:var(--_ods-nx-menu-item-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))]' },
        },
        size: {
          md: { item: 'min-h-[var(--_ods-nx-menu-item-min-h,auto)] py-[var(--_ods-nx-menu-item-py,--spacing(1.5))] px-[var(--_ods-nx-menu-item-px,--spacing(1.5))]' },
        },
      },
    },
    modal: {
      slots: {
        content: 'bg-[color:var(--_ods-nx-dialog-bg,var(--ui-bg))] divide-[color:var(--_ods-nx-dialog-divider,var(--ui-border))]',
        title: 'text-[color:var(--_ods-nx-dialog-title,var(--ui-text-highlighted))]',
      },
      variants: {
        overlay: { true: { overlay: 'bg-[color:var(--_ods-nx-dialog-overlay,color-mix(in_oklab,var(--ui-bg-elevated)_75%,transparent))]' } },
        fullscreen: {
          false: { content: 'rounded-[var(--_ods-nx-dialog-radius,calc(var(--ui-radius)*2))] ring-[color:var(--_ods-nx-dialog-stroke,var(--ui-border))] shadow-[var(--_ods-nx-dialog-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))]' },
        },
      },
    },
    // Pill tabs are the ODS segmented control: a neutral track and a raised neutral thumb.
    tabs: {
      slots: {
        list: 'p-[var(--_ods-nx-tabs-padding,--spacing(1))]',
        trigger: 'rounded-[var(--_ods-nx-tabs-radius,calc(var(--ui-radius)*1.5))] min-h-[var(--_ods-nx-tabs-min-h,auto)] data-[state=inactive]:text-[color:var(--_ods-nx-tabs-text,var(--ui-text-muted))]',
      },
      variants: {
        color: roleVariants('root'),
        variant: {
          pill: {
            list: 'bg-[color:var(--_ods-nx-tabs-track,var(--ui-bg-elevated))] rounded-[var(--_ods-nx-tabs-track-radius,calc(var(--ui-radius)*2))]',
            indicator: 'rounded-[var(--_ods-nx-tabs-radius,calc(var(--ui-radius)*1.5))] shadow-[var(--_ods-nx-tabs-thumb-shadow,0_1px_2px_0_rgb(0_0_0/0.05))]',
          },
        },
      },
      compoundVariants: [
        {
          color: [...ROLES, 'neutral'],
          variant: 'pill',
          class: {
            indicator: 'bg-[color:var(--_ods-nx-tabs-thumb,var(--_ods-nx-role-ui))]',
            trigger: `data-[state=active]:text-[color:var(--_ods-nx-tabs-thumb-text,var(--ui-text-inverted))] ${FOCUS}`,
          },
        },
      ],
    },
  },
}

export default defaultSkin
