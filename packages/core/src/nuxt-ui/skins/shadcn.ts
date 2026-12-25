import type { NuxtUiSkin } from '../index.js'
import { ROLE_COLORS, roleCompounds, roleVariants } from './roles.js'
import { CHECK_BASE, CHECK_LABEL, DISABLED, DISABLED_ITEM, FIELD_BUTTON, FIELD_CLEAR, FIELD_FRAME, FIELD_INVALID, FIELD_READONLY, FOCUS, FOCUS_EDGE, FORCED_ACTIVE, FORCED_CHECKED, FORCED_CURRENT, FORCED_DOT, FORCED_EDGE, FORCED_FILL, FORCED_ICON, FORCED_LINK_TAB_X, FORCED_LINK_TAB_Y, FORCED_MARK, FORCED_SWITCH, FORCED_TAB, FORCED_THUMB, FORCED_TRACK, SQUARE, TABS_INSET_X, TABS_INSET_Y, TABS_PADDING } from './shared.js'

// shadcn variant skin. Variable-first, as `default.ts`: unprefixed classes read
// `--_ods-nx-<component>-<property>` with Nuxt UI's own value as fallback; `shadcn.css` sets the
// variables under [data-ods-variant=shadcn]. Where both skins set a property, the class string is the
// default skin's, character for character, so merging both keeps each (the coexistence rule).
// Class strings stay literal: Tailwind scans this file. Paint that depends on a part's colour reads
// the role bindings of `roles.ts`.

const ROLES = [...ROLE_COLORS]

export const shadcnSkin: NuxtUiSkin = {
  variant: 'shadcn',
  ui: {
    button: {
      slots: {
        base: 'rounded-[var(--_ods-nx-button-radius,calc(var(--ui-radius)*1.5))] disabled:opacity-[var(--_ods-nx-button-disabled-opacity,0.75)] aria-disabled:opacity-[var(--_ods-nx-button-disabled-opacity,0.75)]',
        leadingIcon: FORCED_ICON,
        trailingIcon: FORCED_ICON,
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
        { variant: ['solid', 'outline', 'soft', 'subtle'], class: FORCED_EDGE },
        { square: true, class: SQUARE },
        {
          color: ROLES,
          variant: 'solid',
          class: 'text-[color:var(--_ods-nx-button-solid-text,var(--ui-text-inverted))] bg-[color:var(--_ods-nx-button-solid-fill,var(--_ods-nx-role-ui))] hover:bg-[color:var(--_ods-nx-button-solid-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_75%,transparent))] active:bg-[color:var(--_ods-nx-button-solid-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_75%,transparent))] disabled:bg-[color:var(--_ods-nx-button-solid-fill,var(--_ods-nx-role-ui))] aria-disabled:bg-[color:var(--_ods-nx-button-solid-fill,var(--_ods-nx-role-ui))]',
        },
        {
          color: ROLES,
          variant: 'outline',
          class: `text-[color:var(--_ods-nx-button-tint-text,var(--_ods-nx-role-ui))] bg-[color:var(--_ods-nx-button-outline-fill,transparent)] ring-[color:var(--_ods-nx-button-outline-stroke,color-mix(in_oklab,var(--_ods-nx-role-ui)_50%,transparent))] hover:bg-[color:var(--_ods-nx-button-outline-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] active:bg-[color:var(--_ods-nx-button-outline-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] disabled:bg-[color:var(--_ods-nx-button-outline-fill,transparent)] aria-disabled:bg-[color:var(--_ods-nx-button-outline-fill,transparent)] shadow-[var(--_ods-nx-button-outline-shadow,0_0_#0000)] ${FOCUS_EDGE}`,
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
        // Neutral solid and outline are the shadcn outline button; its secondary button is `color="secondary"`.
        {
          color: 'neutral',
          variant: 'solid',
          class: 'text-[color:var(--_ods-nx-button-neutral-text,var(--ui-text-inverted))] bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] hover:bg-[color:var(--_ods-nx-button-neutral-hover,color-mix(in_oklab,var(--ui-bg-inverted)_90%,transparent))] active:bg-[color:var(--_ods-nx-button-neutral-pressed,color-mix(in_oklab,var(--ui-bg-inverted)_90%,transparent))] disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] aria-disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] border-[length:var(--_ods-nx-button-neutral-border,0px)] border-[color:var(--_ods-nx-button-neutral-stroke,currentColor)]',
        },
        {
          color: 'neutral',
          variant: 'outline',
          class: `text-[color:var(--_ods-nx-button-neutral-text,var(--ui-text))] bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg))] ring-[color:var(--_ods-nx-button-neutral-stroke,var(--ui-border-accented))] hover:bg-[color:var(--_ods-nx-button-neutral-hover,var(--ui-bg-elevated))] active:bg-[color:var(--_ods-nx-button-neutral-pressed,var(--ui-bg-elevated))] disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg))] aria-disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg))] shadow-[var(--_ods-nx-button-outline-shadow,0_0_#0000)] ${FOCUS_EDGE}`,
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
        leading: FIELD_BUTTON,
        trailing: FIELD_BUTTON,
        base: 'rounded-[var(--_ods-nx-field-radius,calc(var(--ui-radius)*1.5))] placeholder:text-[color:var(--_ods-nx-field-placeholder,var(--ui-text-dimmed))] disabled:opacity-[var(--_ods-nx-field-disabled-opacity,0.75)]',
        leadingIcon: FORCED_ICON,
        trailingIcon: FORCED_ICON,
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
        leading: FIELD_BUTTON,
        trailing: FIELD_BUTTON,
        base: 'rounded-[var(--_ods-nx-field-radius,calc(var(--ui-radius)*1.5))] placeholder:text-[color:var(--_ods-nx-field-placeholder,var(--ui-text-dimmed))] disabled:opacity-[var(--_ods-nx-field-disabled-opacity,0.75)]',
        leadingIcon: FORCED_ICON,
        trailingIcon: FORCED_ICON,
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
      slots: { base: 'rounded-[var(--_ods-nx-field-radius,calc(var(--ui-radius)*1.5))] disabled:opacity-[var(--_ods-nx-field-disabled-opacity,0.75)]', leading: FIELD_BUTTON, trailing: FIELD_BUTTON, leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON, itemLeadingIcon: FORCED_ICON, itemTrailingIcon: FORCED_ICON },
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
    selectMenu: { slots: { leading: FIELD_BUTTON, trailing: FIELD_BUTTON, trailingClear: FIELD_CLEAR, leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON, itemLeadingIcon: FORCED_ICON, itemTrailingIcon: FORCED_ICON } },
    inputMenu: { slots: { leading: FIELD_BUTTON, trailing: FIELD_BUTTON, trailingClear: FIELD_CLEAR, leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON, itemLeadingIcon: FORCED_ICON, itemTrailingIcon: FORCED_ICON, tagsItemDeleteIcon: FORCED_ICON } },
    inputTags: { slots: { leading: FIELD_BUTTON, trailing: FIELD_BUTTON, leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON, itemDeleteIcon: FORCED_ICON } },
    inputDate: { slots: { leading: FIELD_BUTTON, trailing: FIELD_BUTTON, leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON } },
    inputTime: { slots: { leading: FIELD_BUTTON, trailing: FIELD_BUTTON, leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON } },
    inputNumber: { slots: { increment: FIELD_BUTTON, decrement: FIELD_BUTTON } },
    contextMenu: { slots: { itemLeadingIcon: FORCED_ICON, itemTrailingIcon: FORCED_ICON } },
    listbox: { slots: { itemLeadingIcon: FORCED_ICON, itemTrailingIcon: FORCED_ICON } },
    checkbox: {
      slots: { base: `rounded-[var(--_ods-nx-check-radius,var(--ui-radius))] ${CHECK_BASE}`, indicator: FORCED_FILL, label: CHECK_LABEL },
      variants: { color: roleVariants('root'), disabled: { true: { root: DISABLED } } },
      compoundVariants: [
        { indicator: ['start', 'end'], class: { icon: FORCED_MARK } },
        { indicator: 'hidden', class: { root: FORCED_CHECKED, icon: FORCED_ICON } },
        { variant: 'list', indicator: ['start', 'end'], class: { base: `${FOCUS} ${FOCUS_EDGE}` } },
        { color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-check-fill,var(--_ods-nx-role-ui))] text-[color:var(--_ods-nx-check-on,var(--ui-text-inverted))]' } },
      ],
    },
    radioGroup: {
      slots: { base: CHECK_BASE, indicator: `${FORCED_FILL} ${FORCED_DOT}`, icon: FORCED_ICON, label: CHECK_LABEL },
      variants: { color: roleVariants('root'), disabled: { true: { item: DISABLED } } },
      compoundVariants: [
        { indicator: 'hidden', class: { item: FORCED_CHECKED } },
        { variant: 'list', indicator: ['start', 'end'], class: { base: `${FOCUS} ${FOCUS_EDGE}` } },
        { color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-check-fill,var(--_ods-nx-role-ui))] after:bg-[color:var(--_ods-nx-check-on,var(--ui-bg))]' } },
      ],
    },
    switch: {
      slots: {
        base: `data-[state=unchecked]:bg-[color:var(--_ods-nx-switch-track,var(--ui-bg-accented))] ${FORCED_SWITCH}`,
        thumb: `bg-[color:var(--_ods-nx-switch-thumb,var(--ui-bg))] shadow-[var(--_ods-nx-switch-thumb-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_THUMB}`,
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
      slots: { root: `rounded-[var(--_ods-nx-card-radius,calc(var(--ui-radius)*2))] ${FORCED_EDGE}` },
      variants: {
        variant: {
          outline: { root: 'bg-[color:var(--_ods-nx-card-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-card-stroke,var(--ui-border))] divide-[color:var(--_ods-nx-card-divider,var(--ui-border))] shadow-[var(--_ods-nx-card-shadow,0_0_#0000)]' },
        },
      },
    },
    badge: {
      slots: { base: FORCED_EDGE, leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON },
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
      slots: { icon: FORCED_ICON },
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
    // Alert has no `base` slot, so a string class is dropped, and its `color` values are strings in
    // Nuxt UI, so an object value breaks tailwind-variants: role bindings and paint are root compounds.
    alert: {
      slots: { root: `rounded-[var(--_ods-nx-alert-radius,calc(var(--ui-radius)*2))] ${FORCED_EDGE}`, icon: FORCED_ICON },
      compoundVariants: [
        ...roleCompounds('root'),
        { color: ROLES, variant: 'solid', class: { root: 'bg-[color:var(--_ods-nx-alert-fill,var(--_ods-nx-role-ui))] text-[color:var(--_ods-nx-alert-on,var(--ui-text-inverted))]' } },
        {
          color: ROLES,
          variant: 'subtle',
          class: { root: 'bg-[color:var(--_ods-nx-alert-soft,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] text-[color:var(--_ods-nx-alert-tint,var(--_ods-nx-role-ui))] ring-[color:var(--_ods-nx-alert-stroke,color-mix(in_oklab,var(--_ods-nx-role-ui)_25%,transparent))]' },
        },
      ],
    },
    progress: {
      slots: { base: `bg-[color:var(--_ods-nx-progress-track,var(--ui-bg-accented))] ${FORCED_TRACK}`, indicator: FORCED_FILL },
      variants: { color: roleVariants('root') },
      compoundVariants: [{ color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-progress-fill,var(--_ods-nx-role-ui))]' } }],
    },
    // Forced colours only: they drop every fill and ring Nuxt UI draws it with.
    slider: { slots: { track: FORCED_TRACK, range: FORCED_FILL, thumb: FORCED_EDGE } },
    pagination: { slots: { item: FORCED_CURRENT } },
    tooltip: {
      slots: {
        content: `bg-[color:var(--_ods-nx-tooltip-bg,var(--ui-bg))] text-[color:var(--_ods-nx-tooltip-text,var(--ui-text-highlighted))] ring-[color:var(--_ods-nx-tooltip-stroke,var(--ui-border))] rounded-[var(--_ods-nx-tooltip-radius,var(--ui-radius))] ${FORCED_EDGE}`,
      },
    },
    dropdownMenu: {
      slots: {
        content: `bg-[color:var(--_ods-nx-menu-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-menu-stroke,var(--ui-border))] rounded-[var(--_ods-nx-menu-radius,calc(var(--ui-radius)*1.5))] shadow-[var(--_ods-nx-menu-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_EDGE}`,
        group: 'p-[var(--_ods-nx-menu-padding,--spacing(1))]',
        item: `before:rounded-[var(--_ods-nx-menu-item-radius,calc(var(--ui-radius)*1.5))] ${DISABLED_ITEM}`,
        itemLeadingIcon: FORCED_ICON,
        itemTrailingIcon: FORCED_ICON,
      },
      variants: {
        active: {
          true: { item: FORCED_ACTIVE },
          false: { item: 'text-[color:var(--_ods-nx-menu-item-text,var(--ui-text))] data-highlighted:before:bg-[color:var(--_ods-nx-menu-item-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))]' },
        },
        size: {
          md: { item: 'min-h-[var(--_ods-nx-menu-item-min-h,auto)] py-[var(--_ods-nx-menu-item-py,--spacing(1.5))] px-[var(--_ods-nx-menu-item-px,--spacing(1.5))]' },
        },
      },
    },
    modal: {
      slots: {
        content: `bg-[color:var(--_ods-nx-dialog-bg,var(--ui-bg))] divide-[color:var(--_ods-nx-dialog-divider,var(--ui-border))] ${FORCED_EDGE}`,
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
        list: TABS_PADDING,
        leadingIcon: FORCED_ICON,
        trigger: 'rounded-[var(--_ods-nx-tabs-radius,calc(var(--ui-radius)*1.5))] min-h-[var(--_ods-nx-tabs-min-h,auto)] data-[state=inactive]:text-[color:var(--_ods-nx-tabs-text,var(--ui-text-muted))]',
      },
      variants: {
        color: roleVariants('root'),
        variant: {
          pill: {
            list: 'bg-[color:var(--_ods-nx-tabs-track,var(--ui-bg-elevated))] rounded-[var(--_ods-nx-tabs-track-radius,calc(var(--ui-radius)*2))]',
            indicator: `rounded-[var(--_ods-nx-tabs-radius,calc(var(--ui-radius)*1.5))] shadow-[var(--_ods-nx-tabs-thumb-shadow,0_1px_2px_0_rgb(0_0_0/0.05))] ${FORCED_TAB}`,
          },
          link: { indicator: FORCED_FILL },
        },
        size: { md: { trigger: 'px-[var(--_ods-nx-tabs-px,--spacing(3))] py-[var(--_ods-nx-tabs-py,--spacing(1.5))]' } },
      },
      compoundVariants: [
        { variant: 'pill', orientation: 'horizontal', class: { indicator: TABS_INSET_Y } },
        { variant: 'pill', orientation: 'vertical', class: { indicator: TABS_INSET_X } },
        { variant: 'link', orientation: 'horizontal', class: { indicator: FORCED_LINK_TAB_Y } },
        { variant: 'link', orientation: 'vertical', class: { indicator: FORCED_LINK_TAB_X } },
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

export default shadcnSkin
