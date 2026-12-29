import type { NuxtUiSkin } from '../index.js'
import { ROLE_COLORS, roleCompounds, roleVariants } from './roles.js'
import { CHECK_BASE, CHECK_LABEL, DISABLED, DISABLED_ITEM, FIELD_FRAME, FIELD_INVALID, FIELD_READONLY, FOCUS, FOCUS_EDGE, FORCED_ACTIVE, FORCED_CHECKED, FORCED_CURRENT, FORCED_DOT, FORCED_EDGE, FORCED_FILL, FORCED_ICON, FORCED_LINK_TAB_X, FORCED_LINK_TAB_Y, FORCED_MARK, FORCED_SWITCH, FORCED_TAB, FORCED_THUMB, FORCED_TRACK, SQUARE, TABS_INSET_X, TABS_INSET_Y, TABS_PADDING } from './shared.js'

// Zen variant skin. Variable-first, as `default.ts`: unprefixed classes read
// `--_ods-nx-<component>-<property>` with Nuxt UI's own value as fallback; `zen.css` sets the variables
// under [data-ods-variant=zen]. Where another skin sets the same property, the class string is that
// skin's, character for character, so merging both keeps each (the coexistence rule).
// Class strings stay literal: Tailwind scans this file.

const ROLES = [...ROLE_COLORS]

// Relief: a key rises under the pointer and sinks when pressed; disabled ones lie flat.
const KEY = 'shadow-[var(--_ods-nx-button-solid-shadow,0_0_#0000)] hover:shadow-[var(--_ods-nx-button-solid-shadow-hover,0_0_#0000)] active:shadow-[var(--_ods-nx-button-press,0_0_#0000)] disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)] aria-disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)]'
const NEUTRAL_KEY = 'shadow-[var(--_ods-nx-button-neutral-shadow,0_0_#0000)] hover:shadow-[var(--_ods-nx-button-neutral-shadow-hover,0_0_#0000)] active:shadow-[var(--_ods-nx-button-press,0_0_#0000)] disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)] aria-disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)]'
const FLAT_PRESS = 'shadow-[var(--_ods-nx-button-flat-shadow,0_0_#0000)] active:shadow-[var(--_ods-nx-button-press,0_0_#0000)] disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)] aria-disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)]'
// shadcn gives its outline buttons a resting shadow, which stays the fallback here.
const OUTLINE_PRESS = 'hover:shadow-[var(--_ods-nx-button-lift,var(--_ods-nx-button-outline-shadow,0_0_#0000))] shadow-[var(--_ods-nx-button-outline-shadow,0_0_#0000)] active:shadow-[var(--_ods-nx-button-press,var(--_ods-nx-button-outline-shadow,0_0_#0000))] disabled:shadow-[var(--_ods-nx-button-disabled-shadow,var(--_ods-nx-button-outline-shadow,0_0_#0000))] aria-disabled:shadow-[var(--_ods-nx-button-disabled-shadow,var(--_ods-nx-button-outline-shadow,0_0_#0000))]'
const CHECK_WELL = 'bg-[color:var(--_ods-nx-check-bg,transparent)] shadow-[var(--_ods-nx-check-well,0_0_#0000)]'
// An edge drawn only under increased contrast.
const FILL_EDGE = 'border-[length:var(--_ods-nx-button-fill-edge,0px)] border-[color:var(--_ods-nx-button-edge-stroke,currentColor)]'

const MOTION = 'transition-[var(--_ods-nx-motion-properties,color,background-color,border-color,outline-color,text-decoration-color,fill,stroke)] duration-[var(--_ods-nx-motion-duration,150ms)]'
const LIFT = 'hover:shadow-[var(--_ods-nx-button-lift,0_0_#0000)]'
const PLAIN = 'bg-[color:var(--_ods-nx-button-plain-fill,transparent)] disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)] aria-disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)]'
const MARK = 'forced-colors:[&:is([aria-selected=true],[aria-pressed=true],[aria-expanded=true],[data-state=open])]:border-b-[3px] inset-ring-[length:var(--_ods-nx-button-mark,0px)] inset-ring-[color:var(--_ods-nx-button-mark-color,currentColor)]'

const FIELD = `${MOTION} hover:not-disabled:shadow-[var(--_ods-nx-field-lift,0_0_#0000)] focus:shadow-[var(--_ods-nx-field-focus,0_0_#0000)] aria-expanded:shadow-[var(--_ods-nx-field-focus,0_0_#0000)]`
const CHOICE = `${MOTION} hover:not-disabled:shadow-[var(--_ods-nx-check-lift,0_0_#0000)] active:not-disabled:shadow-[var(--_ods-nx-button-press,0_0_#0000)]`
// `shadow-[shadow:…]` where Nuxt UI sets a shadow of its own: without the hint twMerge reads a colour and keeps both.
const FLOAT = '[&[data-state]]:[animation-duration:var(--_ods-nx-motion-duration,100ms)]'
const PANEL = '[&[data-state]]:[animation-duration:var(--_ods-nx-motion-duration,200ms)]'
const MENU = `${FLOAT} bg-[color:var(--_ods-nx-menu-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-menu-stroke,var(--ui-border))] rounded-[var(--_ods-nx-menu-radius,calc(var(--ui-radius)*1.5))] shadow-[shadow:var(--_ods-nx-menu-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_EDGE}`
const POPUP = `${FLOAT} bg-[color:var(--_ods-nx-popup-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-popup-stroke,var(--ui-border))] rounded-[var(--_ods-nx-popup-radius,calc(var(--ui-radius)*1.5))] shadow-[shadow:var(--_ods-nx-popup-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_EDGE}`
const ITEM = `${DISABLED_ITEM} rounded-[var(--_ods-nx-item-frame-radius,0px)] duration-[var(--_ods-nx-motion-duration,150ms)] before:duration-[var(--_ods-nx-motion-duration,150ms)] data-highlighted:not-data-disabled:before:bg-[color:var(--_ods-nx-popup-item-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))] data-[state=open]:before:bg-[color:var(--_ods-nx-popup-item-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))] aria-selected:before:bg-[color:var(--_ods-nx-popup-item-selected,transparent)] data-[state=checked]:before:bg-[color:var(--_ods-nx-popup-item-selected,transparent)] active:not-data-disabled:before:shadow-[var(--_ods-nx-button-press,0_0_#0000)]`
const OPTIONS = { item: `${ITEM} before:rounded-[var(--_ods-nx-popup-item-radius,calc(var(--ui-radius)*1.5))]`, itemLeadingIcon: FORCED_ICON, itemTrailingIcon: FORCED_ICON }
const OPTION_SIZE = 'px-[var(--_ods-nx-popup-item-px,--spacing(1.5))]'
const ROW = `${MOTION} [&:focus-visible]:[outline-style:var(--_ods-nx-nav-focus,none)] focus-visible:before:outline-[length:var(--_ods-nx-nav-inner,3px)] rounded-[var(--_ods-nx-popup-item-radius,0px)] hover:not-aria-disabled:bg-[color:var(--_ods-nx-popup-item-hover,transparent)] hover:not-aria-disabled:shadow-[var(--_ods-nx-button-lift,0_0_#0000)] active:not-aria-disabled:shadow-[var(--_ods-nx-button-press,0_0_#0000)] data-[state=open]:bg-[color:var(--_ods-nx-popup-item-selected,transparent)]`
const TILE = `${MOTION} hover:shadow-[var(--_ods-nx-card-lift,0_0_#0000)] active:shadow-[var(--_ods-nx-button-press,0_0_#0000)]`

export const zenSkin: NuxtUiSkin = {
  variant: 'zen',
  ui: {
    button: {
      slots: {
        base: `ods-nx-key ${MOTION} ${MARK} rounded-[var(--_ods-nx-button-radius,calc(var(--ui-radius)*1.5))] disabled:opacity-[var(--_ods-nx-button-disabled-opacity,0.75)] aria-disabled:opacity-[var(--_ods-nx-button-disabled-opacity,0.75)] font-[number:var(--_ods-nx-button-weight,500)] active:translate-y-[var(--_ods-nx-button-press-shift,0px)] disabled:translate-y-0 aria-disabled:translate-y-0`,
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
        { color: 'neutral', class: 'ods-nx-neutral' },
        { color: 'primary', class: 'ods-nx-primary' },
        { color: 'secondary', class: 'ods-nx-secondary' },
        { variant: 'solid', class: 'ods-nx-solid' },
        { variant: ['soft', 'subtle', 'ghost', 'link'], class: LIFT },
        { variant: ['ghost', 'link'], class: PLAIN },
        { variant: 'outline', color: ROLES, class: 'dark:disabled:bg-[color:var(--_ods-nx-button-outline-fill,transparent)] dark:aria-disabled:bg-[color:var(--_ods-nx-button-outline-fill,transparent)]' },
        { variant: 'ghost', color: ROLES, class: 'dark:disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)] dark:aria-disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)]' },
        { variant: 'subtle', color: ROLES, class: 'ring-[color:var(--_ods-nx-button-subtle-stroke,color-mix(in_oklab,var(--_ods-nx-role-ui)_25%,transparent))]' },
        {
          color: ROLES,
          variant: 'solid',
          class: `text-[color:var(--_ods-nx-button-solid-text,var(--ui-text-inverted))] bg-[color:var(--_ods-nx-button-solid-fill,var(--_ods-nx-role-ui))] hover:bg-[color:var(--_ods-nx-button-solid-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_75%,transparent))] active:bg-[color:var(--_ods-nx-button-solid-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_75%,transparent))] disabled:bg-[color:var(--_ods-nx-button-solid-fill,var(--_ods-nx-role-ui))] aria-disabled:bg-[color:var(--_ods-nx-button-solid-fill,var(--_ods-nx-role-ui))] ${KEY} ${FILL_EDGE}`,
        },
        {
          color: 'primary',
          variant: 'solid',
          class: 'bg-[image:var(--_ods-nx-button-primary-satin,none)] active:bg-none disabled:bg-none aria-disabled:bg-none',
        },
        {
          color: ROLES,
          variant: 'outline',
          class: `text-[color:var(--_ods-nx-button-tint-text,var(--_ods-nx-role-ui))] bg-[color:var(--_ods-nx-button-outline-fill,transparent)] ring-[color:var(--_ods-nx-button-outline-stroke,color-mix(in_oklab,var(--_ods-nx-role-ui)_50%,transparent))] hover:bg-[color:var(--_ods-nx-button-outline-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] active:bg-[color:var(--_ods-nx-button-outline-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] disabled:bg-[color:var(--_ods-nx-button-outline-fill,transparent)] aria-disabled:bg-[color:var(--_ods-nx-button-outline-fill,transparent)] ${OUTLINE_PRESS} ${FOCUS_EDGE}`,
        },
        {
          color: ROLES,
          variant: 'soft',
          class: `text-[color:var(--_ods-nx-button-tint-text,var(--_ods-nx-role-ui))] bg-[color:var(--_ods-nx-button-soft-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] hover:bg-[color:var(--_ods-nx-button-soft-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_15%,transparent))] active:bg-[color:var(--_ods-nx-button-soft-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_15%,transparent))] disabled:bg-[color:var(--_ods-nx-button-soft-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] aria-disabled:bg-[color:var(--_ods-nx-button-soft-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] ${FLAT_PRESS} ${FILL_EDGE}`,
        },
        {
          color: ROLES,
          variant: 'subtle',
          class: `text-[color:var(--_ods-nx-action-text,var(--_ods-nx-role-ui))] bg-[color:var(--_ods-nx-action-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] hover:bg-[color:var(--_ods-nx-action-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_15%,transparent))] active:bg-[color:var(--_ods-nx-action-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_15%,transparent))] disabled:bg-[color:var(--_ods-nx-action-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] aria-disabled:bg-[color:var(--_ods-nx-action-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] ${FLAT_PRESS}`,
        },
        {
          color: ROLES,
          variant: 'ghost',
          class: `text-[color:var(--_ods-nx-button-tint-text,var(--_ods-nx-role-ui))] hover:bg-[color:var(--_ods-nx-button-ghost-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] active:bg-[color:var(--_ods-nx-button-ghost-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] ${FLAT_PRESS}`,
        },
        {
          color: ROLES,
          variant: 'link',
          class: `text-[color:var(--_ods-nx-button-tint-text,var(--_ods-nx-role-ui))] hover:text-[color:var(--_ods-nx-button-link-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_75%,transparent))] active:text-[color:var(--_ods-nx-button-link-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_75%,transparent))] hover:[text-decoration-line:var(--_ods-nx-button-link-line,none)] hover:bg-[color:var(--_ods-nx-action-wash,transparent)] active:bg-[color:var(--_ods-nx-action-down,transparent)] disabled:text-[color:var(--_ods-nx-action-text,var(--_ods-nx-role-ui))] aria-disabled:text-[color:var(--_ods-nx-action-text,var(--_ods-nx-role-ui))] ${FLAT_PRESS}`,
        },
        {
          color: 'neutral',
          variant: ['soft', 'subtle'],
          class: `text-[color:var(--_ods-nx-action-text,var(--ui-text))] bg-[color:var(--_ods-nx-action-fill,var(--ui-bg-elevated))] hover:bg-[color:var(--_ods-nx-action-hover,color-mix(in_oklab,var(--ui-bg-accented)_75%,transparent))] active:bg-[color:var(--_ods-nx-action-pressed,color-mix(in_oklab,var(--ui-bg-accented)_75%,transparent))] disabled:bg-[color:var(--_ods-nx-action-fill,var(--ui-bg-elevated))] aria-disabled:bg-[color:var(--_ods-nx-action-fill,var(--ui-bg-elevated))]`,
        },
        {
          color: 'neutral',
          variant: 'ghost',
          class: 'text-[color:var(--_ods-nx-action-text,var(--ui-text))] hover:bg-[color:var(--_ods-nx-action-wash,var(--ui-bg-elevated))] active:bg-[color:var(--_ods-nx-action-down,var(--ui-bg-elevated))] hover:disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)] hover:aria-disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)] dark:hover:disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)] dark:hover:aria-disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)]',
        },
        {
          color: 'neutral',
          variant: 'link',
          class: 'text-[color:var(--_ods-nx-action-text,var(--ui-text-muted))] disabled:text-[color:var(--_ods-nx-action-text,var(--ui-text-muted))] aria-disabled:text-[color:var(--_ods-nx-action-text,var(--ui-text-muted))] hover:bg-[color:var(--_ods-nx-action-wash,transparent)] active:bg-[color:var(--_ods-nx-action-down,transparent)] hover:[text-decoration-line:var(--_ods-nx-button-link-line,none)]',
        },
        { color: 'neutral', variant: ['soft', 'subtle', 'ghost', 'link'], class: FLAT_PRESS },
        { color: 'neutral', variant: 'soft', class: FILL_EDGE },
        { color: 'neutral', variant: 'subtle', class: 'ring-[color:var(--_ods-nx-button-subtle-stroke,var(--ui-border-accented))]' },
        // Neutral solid and outline share the control frame, like the native and Quasar neutral button.
        {
          color: 'neutral',
          variant: 'solid',
          class: `text-[color:var(--_ods-nx-button-neutral-text,var(--ui-text-inverted))] bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] hover:bg-[color:var(--_ods-nx-button-neutral-hover,color-mix(in_oklab,var(--ui-bg-inverted)_90%,transparent))] active:bg-[color:var(--_ods-nx-button-neutral-pressed,color-mix(in_oklab,var(--ui-bg-inverted)_90%,transparent))] disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] aria-disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] border-[length:var(--_ods-nx-button-neutral-border,0px)] border-[color:var(--_ods-nx-button-neutral-stroke,currentColor)] bg-[image:var(--_ods-nx-button-neutral-sheen,none)] active:bg-none disabled:bg-none aria-disabled:bg-none ${NEUTRAL_KEY}`,
        },
        {
          color: 'neutral',
          variant: 'outline',
          class: `text-[color:var(--_ods-nx-button-neutral-text,var(--ui-text))] bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg))] ring-[color:var(--_ods-nx-button-neutral-stroke,var(--ui-border-accented))] hover:bg-[color:var(--_ods-nx-button-neutral-hover,var(--ui-bg-elevated))] active:bg-[color:var(--_ods-nx-button-neutral-pressed,var(--ui-bg-elevated))] disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg))] aria-disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg))] ${OUTLINE_PRESS} ${FOCUS_EDGE}`,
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
        base: `${FIELD} rounded-[var(--_ods-nx-field-radius,calc(var(--ui-radius)*1.5))] placeholder:text-[color:var(--_ods-nx-field-placeholder,var(--ui-text-dimmed))] disabled:opacity-[var(--_ods-nx-field-disabled-opacity,0.75)]`,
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
        base: `${FIELD} rounded-[var(--_ods-nx-field-radius,calc(var(--ui-radius)*1.5))] placeholder:text-[color:var(--_ods-nx-field-placeholder,var(--ui-text-dimmed))] disabled:opacity-[var(--_ods-nx-field-disabled-opacity,0.75)]`,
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
    select: {
      slots: { base: `${FIELD} rounded-[var(--_ods-nx-field-radius,calc(var(--ui-radius)*1.5))] disabled:opacity-[var(--_ods-nx-field-disabled-opacity,0.75)]`, leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON, content: POPUP, ...OPTIONS },
      variants: {
        color: roleVariants(),
        variant: {
          outline: `${FIELD_FRAME} text-[color:var(--_ods-nx-field-text,var(--ui-text-highlighted))] hover:bg-[color:var(--_ods-nx-field-bg-hover,var(--ui-bg-elevated))]`,
        },
        size: {
          sm: { base: 'h-[var(--_ods-nx-field-h-sm,auto)] px-[var(--_ods-nx-field-px,--spacing(2.5))]' },
          md: { base: 'h-[var(--_ods-nx-field-h-md,auto)] px-[var(--_ods-nx-field-px,--spacing(2.5))]', item: OPTION_SIZE },
          lg: { base: 'h-[var(--_ods-nx-field-h-lg,auto)] px-[var(--_ods-nx-field-px,--spacing(3))]' },
        },
      },
      compoundVariants: [
        { variant: ['outline', 'subtle', 'soft', 'ghost'], class: FOCUS },
        { variant: ['outline', 'subtle'], class: FOCUS_EDGE },
        { color: 'error', highlight: true, class: FIELD_INVALID },
      ],
    },
    selectMenu: { slots: { leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON, content: POPUP, ...OPTIONS }, variants: { size: { md: { item: OPTION_SIZE } } } },
    inputMenu: { slots: { leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON, content: POPUP, ...OPTIONS, tagsItemDeleteIcon: FORCED_ICON }, variants: { size: { md: { item: OPTION_SIZE } } } },
    inputTags: { slots: { leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON, itemDeleteIcon: FORCED_ICON } },
    inputDate: { slots: { leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON } },
    inputTime: { slots: { leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON } },
    contextMenu: { slots: { content: POPUP, ...OPTIONS }, variants: { size: { md: { item: OPTION_SIZE } } } },
    listbox: { slots: { ...OPTIONS }, variants: { size: { md: { item: OPTION_SIZE } } } },
    commandPalette: { slots: OPTIONS },
    checkbox: {
      slots: { base: `rounded-[var(--_ods-nx-check-radius,var(--ui-radius))] ${CHECK_BASE} ${CHECK_WELL} ${CHOICE}`, indicator: FORCED_FILL, label: CHECK_LABEL },
      variants: { color: roleVariants('root'), disabled: { true: { root: DISABLED } } },
      compoundVariants: [
        { indicator: ['start', 'end'], class: { icon: FORCED_MARK } },
        { indicator: 'hidden', class: { root: FORCED_CHECKED, icon: FORCED_ICON } },
        { variant: 'list', indicator: ['start', 'end'], class: { base: `${FOCUS} ${FOCUS_EDGE}` } },
        { color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-check-fill,var(--_ods-nx-role-ui))] text-[color:var(--_ods-nx-check-on,var(--ui-text-inverted))]' } },
      ],
    },
    radioGroup: {
      slots: { base: `${CHECK_BASE} ${CHECK_WELL} ${CHOICE}`, indicator: `${FORCED_FILL} ${FORCED_DOT}`, icon: FORCED_ICON, label: CHECK_LABEL },
      variants: { color: roleVariants('root'), disabled: { true: { item: DISABLED } } },
      compoundVariants: [
        { indicator: 'hidden', class: { item: FORCED_CHECKED } },
        { variant: 'list', indicator: ['start', 'end'], class: { base: `${FOCUS} ${FOCUS_EDGE}` } },
        { color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-check-fill,var(--_ods-nx-role-ui))] after:bg-[color:var(--_ods-nx-check-on,var(--ui-bg))]' } },
      ],
    },
    switch: {
      slots: {
        base: `data-[state=unchecked]:bg-[color:var(--_ods-nx-switch-track,var(--ui-bg-accented))] data-[state=unchecked]:border-[color:var(--_ods-nx-switch-stroke,transparent)] shadow-[var(--_ods-nx-switch-well,0_0_#0000)] ${FORCED_SWITCH} ${CHOICE}`,
        thumb: `bg-[color:var(--_ods-nx-switch-thumb,var(--ui-bg))] shadow-[shadow:var(--_ods-nx-switch-thumb-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_THUMB} duration-[var(--_ods-nx-motion-duration,200ms)]`,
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
    pageCard: {
      slots: { root: 'rounded-[var(--_ods-nx-tile-radius,calc(var(--ui-radius)*2))]' },
      variants: { to: { true: { root: TILE } } },
      compoundVariants: [{ to: true, variant: 'outline', class: { root: 'bg-[color:var(--_ods-nx-tile-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-tile-stroke,var(--ui-border))] shadow-[var(--_ods-nx-tile-shadow,0_0_#0000)] hover:bg-[color:var(--_ods-nx-tile-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))]' } }],
    },
    navigationMenu: {
      slots: { link: ROW, childLink: ROW, linkLeadingIcon: FORCED_ICON, childLinkIcon: FORCED_ICON },
      variants: { active: { true: { link: 'shadow-[var(--_ods-nx-nav-current,0_0_#0000)] bg-[color:var(--_ods-nx-nav-current-bg,transparent)]' } } },
    },
    link: {
      compoundVariants: [{ disabled: false, class: `${MOTION} hover:bg-[color:var(--_ods-nx-popup-item-hover,transparent)] active:bg-[color:var(--_ods-nx-popup-item-selected,transparent)] hover:[text-decoration-line:var(--_ods-nx-button-link-line,none)]` }],
    },
    table: {
      slots: {
        tbody: '[&>tr]:data-[selectable=true]:hover:bg-[color:var(--_ods-nx-popup-item-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))]',
        tr: `${MOTION} data-[selected=true]:bg-[color:var(--_ods-nx-popup-item-selected,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))] data-[selected=true]:shadow-[var(--_ods-nx-row-mark,0_0_#0000)]`,
      },
    },
    card: {
      slots: {
        root: `rounded-[var(--_ods-nx-card-radius,calc(var(--ui-radius)*2))] ${FORCED_EDGE} [&:is(a,button,[role=link])]:hover:shadow-[var(--_ods-nx-card-lift,0_0_#0000)] [&:is(a,button,[role=link])]:active:shadow-[var(--_ods-nx-button-press,0_0_#0000)] duration-[var(--_ods-nx-motion-duration,0ms)]`,
        header: 'p-[var(--_ods-nx-card-bar-padding,--spacing(4))] sm:px-[var(--_ods-nx-card-bar-padding,--spacing(6))]',
        body: 'p-[var(--_ods-nx-card-padding,--spacing(4))] sm:p-[var(--_ods-nx-card-padding,--spacing(6))]',
        footer: 'p-[var(--_ods-nx-card-bar-padding,--spacing(4))] sm:px-[var(--_ods-nx-card-bar-padding,--spacing(6))]',
      },
      variants: {
        variant: {
          outline: { root: 'bg-[color:var(--_ods-nx-card-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-card-stroke,var(--ui-border))] divide-[color:var(--_ods-nx-card-divider,var(--ui-border))] shadow-[var(--_ods-nx-card-shadow,0_0_#0000)] bg-[image:var(--_ods-nx-card-sheen,none)]' },
        },
      },
    },
    badge: {
      slots: { base: FORCED_EDGE, leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON },
      variants: {
        color: roleVariants(),
        size: {
          md: { base: 'rounded-[var(--_ods-nx-badge-radius,calc(var(--ui-radius)*1.5))] min-h-[var(--_ods-nx-badge-min-h,auto)] p-[var(--_ods-nx-badge-padding,--spacing(1)_--spacing(2))] font-[number:var(--_ods-nx-badge-weight,500)]' },
        },
      },
      compoundVariants: [
        { color: ROLES, variant: 'solid', class: 'bg-[color:var(--_ods-nx-badge-fill,var(--_ods-nx-role-ui))] text-[color:var(--_ods-nx-badge-on,var(--ui-text-inverted))]' },
        { color: ROLES, variant: 'soft', class: 'bg-[color:var(--_ods-nx-badge-soft,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] text-[color:var(--_ods-nx-badge-tint,var(--_ods-nx-role-ui))]' },
        { color: ROLES, variant: 'subtle', class: 'bg-[color:var(--_ods-nx-badge-subtle,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] text-[color:var(--_ods-nx-badge-ink,var(--_ods-nx-role-ui))]' },
        { color: ROLES, variant: 'outline', class: 'text-[color:var(--_ods-nx-badge-ink,var(--_ods-nx-role-ui))]' },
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
    // Nuxt UI's Alert colours are strings but it has no base slot: bindings and paint go on root.
    alert: {
      slots: { root: `rounded-[var(--_ods-nx-alert-radius,calc(var(--ui-radius)*2))] ${FORCED_EDGE}`, description: 'opacity-[var(--_ods-nx-alert-opacity,0.9)]', icon: FORCED_ICON },
      compoundVariants: [
        ...roleCompounds('root'),
        { color: ROLES, variant: 'soft', class: { root: 'bg-[color:var(--_ods-nx-alert-wash,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] text-[color:var(--_ods-nx-alert-ink,var(--_ods-nx-role-ui))]' } },
        { color: ROLES, variant: 'solid', class: { root: 'bg-[color:var(--_ods-nx-alert-fill,var(--_ods-nx-role-ui))] text-[color:var(--_ods-nx-alert-on,var(--ui-text-inverted))]' } },
        {
          color: ROLES,
          variant: 'subtle',
          class: { root: 'bg-[color:var(--_ods-nx-alert-soft,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] text-[color:var(--_ods-nx-alert-tint,var(--_ods-nx-role-ui))] ring-[color:var(--_ods-nx-alert-stroke,color-mix(in_oklab,var(--_ods-nx-role-ui)_25%,transparent))]' },
        },
      ],
    },
    progress: {
      slots: { base: `bg-[color:var(--_ods-nx-progress-track,var(--ui-bg-accented))] shadow-[var(--_ods-nx-progress-well,0_0_#0000)] ${FORCED_TRACK}`, indicator: FORCED_FILL },
      variants: { color: roleVariants('root') },
      compoundVariants: [{ color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-progress-fill,var(--_ods-nx-role-ui))]' } }],
    },
    // Forced colours only: they drop every fill and ring Nuxt UI draws it with.
    slider: { slots: { track: FORCED_TRACK, range: FORCED_FILL, thumb: FORCED_EDGE } },
    pagination: { slots: { item: FORCED_CURRENT } },
    tooltip: {
      slots: {
        content: `${FLOAT} bg-[color:var(--_ods-nx-tooltip-bg,var(--ui-bg))] text-[color:var(--_ods-nx-tooltip-text,var(--ui-text-highlighted))] ring-[color:var(--_ods-nx-tooltip-stroke,var(--ui-border))] rounded-[var(--_ods-nx-tooltip-radius,var(--ui-radius))] shadow-[shadow:var(--_ods-nx-tooltip-shadow,0_1px_3px_0_rgb(0_0_0/0.1),0_1px_2px_-1px_rgb(0_0_0/0.1))] ${FORCED_EDGE}`,
      },
    },
    dropdownMenu: {
      slots: {
        content: MENU,
        group: 'p-[var(--_ods-nx-menu-padding,--spacing(1))]',
        item: `${ITEM} before:rounded-[var(--_ods-nx-menu-item-radius,calc(var(--ui-radius)*1.5))]`,
        itemLeadingIcon: FORCED_ICON,
        itemTrailingIcon: FORCED_ICON,
      },
      variants: {
        active: {
          true: { item: FORCED_ACTIVE },
          false: { item: 'text-[color:var(--_ods-nx-menu-item-text,var(--ui-text))] data-highlighted:text-[color:var(--_ods-nx-menu-item-text-hover,var(--ui-text-highlighted))] data-highlighted:before:bg-[color:var(--_ods-nx-menu-item-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))]' },
        },
        size: {
          md: { item: 'min-h-[var(--_ods-nx-menu-item-min-h,auto)] py-[var(--_ods-nx-menu-item-py,--spacing(1.5))] px-[var(--_ods-nx-menu-item-px,--spacing(1.5))]' },
        },
      },
    },
    toast: {
      slots: {
        root: `bg-[color:var(--_ods-nx-tile-bg,var(--ui-bg))] rounded-[var(--_ods-nx-toast-radius,calc(var(--ui-radius)*2))] ring-[color:var(--_ods-nx-popup-stroke,var(--ui-border))] shadow-[shadow:var(--_ods-nx-popup-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_EDGE}`,
        title: 'text-[color:var(--_ods-nx-panel-title,var(--ui-text-highlighted))]',
        icon: FORCED_ICON,
      },
    },
    slideover: {
      slots: {
        content: `${PANEL} bg-[color:var(--_ods-nx-panel-bg,var(--ui-bg))] divide-[color:var(--_ods-nx-panel-divider,var(--ui-border))] sm:shadow-[shadow:var(--_ods-nx-panel-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_EDGE}`,
        title: 'text-[color:var(--_ods-nx-panel-title,var(--ui-text-highlighted))]',
      },
      variants: {
        overlay: { true: { overlay: `${PANEL} bg-[color:var(--_ods-nx-panel-overlay,color-mix(in_oklab,var(--ui-bg-elevated)_75%,transparent))]` } },
      },
    },
    modal: {
      slots: {
        content: `${PANEL} bg-[color:var(--_ods-nx-dialog-bg,var(--ui-bg))] divide-[color:var(--_ods-nx-dialog-divider,var(--ui-border))] ${FORCED_EDGE}`,
        title: 'text-[color:var(--_ods-nx-dialog-title,var(--ui-text-highlighted))]',
        footer: 'gap-[var(--_ods-nx-dialog-actions-gap,--spacing(1.5))]',
      },
      variants: {
        overlay: { true: { overlay: `${PANEL} bg-[color:var(--_ods-nx-dialog-overlay,color-mix(in_oklab,var(--ui-bg-elevated)_75%,transparent))]` } },
        fullscreen: {
          false: { content: 'rounded-[var(--_ods-nx-dialog-radius,calc(var(--ui-radius)*2))] ring-[color:var(--_ods-nx-dialog-stroke,var(--ui-border))] shadow-[shadow:var(--_ods-nx-dialog-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))]' },
        },
      },
    },
    // Pill tabs are the ODS segmented control: a neutral track and a raised neutral thumb.
    tabs: {
      slots: {
        list: TABS_PADDING,
        indicator: 'duration-[var(--_ods-nx-motion-duration,200ms)]',
        leadingIcon: FORCED_ICON,
        trigger: `${MOTION} hover:not-disabled:shadow-[var(--_ods-nx-button-lift,0_0_#0000)] active:not-disabled:shadow-[var(--_ods-nx-button-press,0_0_#0000)] rounded-[var(--_ods-nx-tabs-radius,calc(var(--ui-radius)*1.5))] min-h-[var(--_ods-nx-tabs-min-h,auto)] data-[state=inactive]:text-[color:var(--_ods-nx-tabs-text,var(--ui-text-muted))] hover:data-[state=inactive]:not-disabled:text-[color:var(--_ods-nx-tabs-text-hover,var(--ui-text))] hover:data-[state=inactive]:not-disabled:bg-[color:var(--_ods-nx-tabs-hover,transparent)]`,
      },
      variants: {
        color: roleVariants('root'),
        variant: {
          pill: {
            list: 'bg-[color:var(--_ods-nx-tabs-track,var(--ui-bg-elevated))] rounded-[var(--_ods-nx-tabs-track-radius,calc(var(--ui-radius)*2))] shadow-[var(--_ods-nx-tabs-well,0_0_#0000)]',
            indicator: `rounded-[var(--_ods-nx-tabs-radius,calc(var(--ui-radius)*1.5))] shadow-[shadow:var(--_ods-nx-tabs-thumb-shadow,0_1px_2px_0_rgb(0_0_0/0.05))] bg-[image:var(--_ods-nx-tabs-thumb-sheen,none)] bg-[length:var(--_ods-nx-tabs-thumb-sheen-size,auto)] bg-[position:var(--_ods-nx-tabs-thumb-sheen-at,0_0)] bg-no-repeat border-b-[length:var(--_ods-nx-tabs-mark,0px)] border-b-[color:currentColor] ${FORCED_TAB}`,
          },
          link: { indicator: FORCED_FILL },
        },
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
            trigger: `data-[state=active]:text-[color:var(--_ods-nx-tabs-thumb-text,var(--ui-text-inverted))] data-[state=active]:font-[number:var(--_ods-nx-tabs-active-weight,500)] ${FOCUS}`,
          },
        },
      ],
    },
  },
}

export default zenSkin
