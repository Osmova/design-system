import type { NuxtUiSkin } from '../index.js'
import { ROLE_COLORS, roleCompounds, roleVariants } from './roles.js'
import { AREA_SIZES, CHECK_BASE, CHECK_LABEL, CHOICE_EDGE, CLOSE, COMBO, COMBO_TRIGGER, DISABLED, DISABLED_ITEM, FIELD_FRAME, FIELD_INVALID, FIELD_READONLY, FLOAT, FOCUS, FOCUS_EDGE, FORCED_ACTIVE, FORCED_CHECKED, FORCED_CURRENT, FORCED_DOT, FORCED_EDGE, FORCED_FILL, FORCED_ICON, FORCED_LINK_TAB_X, FORCED_LINK_TAB_Y, FORCED_MARK, FORCED_SWITCH, FORCED_TAB, FORCED_THUMB, FORCED_TRACK, ITEM_STATES, MARK, NOTE_CLOSE, PANEL, PLAIN, PLAIN_DARK, PLAIN_HOVER, SQUARE, TABS_INSET_X, TABS_INSET_Y, TABS_PADDING, TAG_INPUT, TAG_SIZES } from './shared.js'

// Ink variant skin: a paper notebook drawn with a pen. Variable-first, as `default.ts`: `ink.css` sets the
// variables under [data-ods-variant=ink] and each class falls back to Nuxt UI's own value. A drawing is a
// border image, or a pseudo-element whose content is `none` unless a variable draws it. A part another skin
// already paints takes that skin's class, character for character; the others read ink-only variables
// (combo, popup, option, nav, slideover), so merging paints nothing in another variant.
// Class strings stay literal: Tailwind scans this file.

const ROLES = [...ROLE_COLORS]
const COLORS = [...ROLES, 'neutral']

const FRAME = '[border-image:var(--_ods-nx-button-frame,none)] hover:[border-image:var(--_ods-nx-button-frame-bold,none)] disabled:[border-image:var(--_ods-nx-button-frame,none)] aria-disabled:[border-image:var(--_ods-nx-button-frame,none)]'
// Open or chosen, a button without a frame takes one.
const HELD = '[border-image:var(--_ods-nx-button-held-frame,none)]'
// A role other than the main one fills both ends of the shape with its pattern.
const PATTERN = '[position:var(--_ods-nx-button-position,static)] before:content-[var(--_ods-nx-button-pattern,none)] before:absolute before:inset-px before:rounded-[inherit] before:bg-current before:[mask:var(--_ods-nx-button-pattern-mask,none)] before:pointer-events-none'
// Plain words: the pen underlines them; the role sign comes first.
const WORD = '[position:var(--_ods-nx-button-position,static)] before:content-[var(--_ods-nx-button-underline,none)] before:absolute before:inset-x-2 before:bottom-0 before:h-[7px] before:bg-current before:[mask:var(--_ods-nx-button-underline-mask,none)] before:pointer-events-none before:origin-left rtl:before:origin-right before:scale-x-0 before:transition-[scale] before:duration-280 motion-reduce:before:transition-none hover:before:scale-x-100 disabled:before:scale-x-0 aria-disabled:before:scale-x-0 after:content-[var(--_ods-nx-button-sign,none)] after:order-first after:size-3 after:shrink-0 after:bg-current after:[mask:var(--_ods-nx-button-sign-mask,none)]'
// An icon alone is circled in one gesture.
const CIRCLED = 'before:inset-0 before:h-auto before:[mask:var(--_ods-nx-button-circle-mask,none)] before:scale-x-100 before:opacity-0 before:transition-none hover:before:opacity-55 disabled:before:opacity-0 aria-disabled:before:opacity-0 after:hidden'

// The ruled line a field is written on: on the wrapper of an input, or on the trigger itself.
const LINE = 'after:content-[var(--_ods-nx-field-line,none)] after:absolute after:inset-x-0 after:bottom-[var(--_ods-nx-field-line-bottom,0px)] after:h-[var(--_ods-nx-field-line-height,0px)] after:bg-[color:var(--_ods-nx-field-line-paint,currentColor)] after:[mask:var(--_ods-nx-field-line-mask,none)] after:pointer-events-none'
const LINE_INVALID = 'after:border-[color:var(--_ods-nx-field-line-invalid,currentColor)]'
// The line shows focus, so the outline rests (it returns under increased contrast and forced colours).
const FIELD_FOCUS = '[--tw-outline-style:var(--_ods-nx-field-outline,solid)]'
const FIELD_RING = 'ring-[length:var(--_ods-nx-field-ring,1px)]'
const FIELD_COMPOUNDS = [
  { variant: ['outline', 'subtle', 'soft', 'ghost'], class: FOCUS },
  { variant: ['outline', 'subtle'], class: FOCUS_EDGE },
  { color: 'error', highlight: true, class: FIELD_INVALID },
]
const LINED = ['outline', 'subtle', 'soft']
// The same paper for the fields the default and shadcn skins leave to the bridge.

// Menus, dialogs and notes: a drawn frame with its hatched shadow.
const SHEET = '[border-image:var(--_ods-nx-popup-frame,none)] ring-[length:var(--_ods-nx-popup-ring,1px)]'
const POPUP = `${FLOAT} shadow-[shadow:var(--_ods-nx-popup-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] bg-[color:var(--_ods-nx-popup-bg,var(--ui-bg))] rounded-[var(--_ods-nx-popup-radius,calc(var(--ui-radius)*1.5))] ${FORCED_EDGE} ${SHEET}`
// A brush wash behind the row.
const OPTION = `${DISABLED_ITEM} rounded-[var(--_ods-nx-item-frame-radius,0px)] before:[mask:var(--_ods-nx-option-wash,none)] min-h-[var(--_ods-nx-option-min-h,auto)] ${ITEM_STATES}`
const MENU_WASH = `${DISABLED_ITEM} ${ITEM_STATES} rounded-[var(--_ods-nx-item-frame-radius,0px)] before:[mask:var(--_ods-nx-option-wash,none)]`
// The words of a chosen value or a button are cut at their line, which is lower than the letters of the ink face.
const WORDS = 'py-[var(--_ods-nx-text-bleed,0px)] -my-[var(--_ods-nx-text-bleed,0px)]'
// A row higher than its words keeps them in the middle.
const OPTION_SIZES = {
  xs: { item: 'py-[max(--spacing(1),(var(--_ods-nx-option-min-h,0px)-1lh)/2)]' },
  sm: { item: 'py-[max(--spacing(1.5),(var(--_ods-nx-option-min-h,0px)-1lh)/2)]' },
  md: { item: 'py-[max(--spacing(1.5),(var(--_ods-nx-option-min-h,0px)-1lh)/2)]' },
  lg: { item: 'py-[max(--spacing(2),(var(--_ods-nx-option-min-h,0px)-1lh)/2)]' },
  xl: { item: 'py-[max(--spacing(2),(var(--_ods-nx-option-min-h,0px)-1lh)/2)]' },
}
const PICKER = { content: POPUP, item: OPTION, leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON, itemLeadingIcon: FORCED_ICON, itemTrailingIcon: FORCED_ICON }
const COMBO_SIZES = {
  xs: OPTION_SIZES.xs,
  sm: { ...TAG_SIZES.sm, ...OPTION_SIZES.sm },
  md: { ...TAG_SIZES.md, ...OPTION_SIZES.md },
  lg: { ...TAG_SIZES.lg, ...OPTION_SIZES.lg },
  xl: { ...TAG_SIZES.xl, ...OPTION_SIZES.xl },
}

// A sign before the words of a note, unless it brings its own icon.
const SIGN = 'before:content-[var(--_ods-nx-note-sign,none)] before:shrink-0 before:size-[var(--_ods-nx-note-sign-size,0px)] before:bg-current before:[mask:var(--_ods-nx-note-sign-mask,none)]'
const NOTE_PATTERN = 'after:content-[var(--_ods-nx-note-pattern,none)] after:absolute after:inset-px after:rounded-[inherit] after:bg-current after:[mask:var(--_ods-nx-note-pattern-mask,none)] after:pointer-events-none'
const NOTE_FRAME = '[border-image:var(--_ods-nx-note-frame,none)]'
const NOTE_RING = 'ring-[length:var(--_ods-nx-note-ring,1px)]'

const BOX = '[position:var(--_ods-nx-check-position,static)] ring-[length:var(--_ods-nx-check-ring,1px)] before:content-[var(--_ods-nx-check-drawn,none)] before:absolute before:inset-0 before:bg-[color:var(--_ods-nx-check-paint,currentColor)]'

export const inkSkin: NuxtUiSkin = {
  variant: 'ink',
  ui: {
    button: {
      slots: {
        base: `ods-nx-key ${MARK} rounded-[var(--_ods-nx-button-radius,calc(var(--ui-radius)*1.5))] disabled:opacity-[var(--_ods-nx-button-disabled-opacity,0.75)] aria-disabled:opacity-[var(--_ods-nx-button-disabled-opacity,0.75)]`,
        label: WORDS,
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
        fieldGroup: {
          horizontal: 'not-only:first:rounded-e-[var(--_ods-nx-group-radius,0px)] not-only:last:rounded-s-[var(--_ods-nx-group-radius,0px)] not-last:not-first:rounded-[var(--_ods-nx-group-radius,0px)]',
          vertical: 'not-only:first:rounded-b-[var(--_ods-nx-group-radius,0px)] not-only:last:rounded-t-[var(--_ods-nx-group-radius,0px)] not-last:not-first:rounded-[var(--_ods-nx-group-radius,0px)]',
        },
      },
      compoundVariants: [
        { variant: ['solid', 'outline', 'soft', 'subtle', 'ghost', 'link'], class: FOCUS },
        { variant: ['solid', 'outline', 'soft', 'subtle'], class: FORCED_EDGE },
        { square: true, class: SQUARE },
        { variant: ['solid', 'outline', 'subtle'], class: `${FRAME} ${PATTERN}` },
        { variant: ['outline', 'subtle'], class: 'ring-[length:var(--_ods-nx-button-ring,1px)]' },
        { variant: 'soft', class: PATTERN },
        { variant: ['ghost', 'link'], class: WORD },
        { variant: ['ghost', 'link'], class: PLAIN },
        { variant: 'outline', color: ROLES, class: 'dark:disabled:bg-[color:var(--_ods-nx-button-outline-fill,transparent)] dark:aria-disabled:bg-[color:var(--_ods-nx-button-outline-fill,transparent)]' },
        { variant: 'ghost', color: ROLES, class: PLAIN_DARK },
        { variant: ['soft', 'ghost', 'link'], class: HELD },
        { variant: ['ghost', 'link'], square: true, class: CIRCLED },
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
          variant: 'subtle',
          class: 'bg-[color:var(--_ods-nx-action-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] hover:bg-[color:var(--_ods-nx-action-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_15%,transparent))] active:bg-[color:var(--_ods-nx-action-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_15%,transparent))] disabled:bg-[color:var(--_ods-nx-action-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] aria-disabled:bg-[color:var(--_ods-nx-action-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))]',
        },
        {
          color: ROLES,
          variant: 'ghost',
          class: 'text-[color:var(--_ods-nx-button-tint-text,var(--_ods-nx-role-ui))] hover:bg-[color:var(--_ods-nx-button-ghost-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] active:bg-[color:var(--_ods-nx-button-ghost-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))]',
        },
        {
          color: ROLES,
          variant: 'link',
          class: 'text-[color:var(--_ods-nx-button-tint-text,var(--_ods-nx-role-ui))] hover:text-[color:var(--_ods-nx-button-link-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_75%,transparent))] active:text-[color:var(--_ods-nx-button-link-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_75%,transparent))]',
        },
        // Neutral solid and outline share the control frame, like the native and Quasar neutral button.
        {
          color: 'neutral',
          variant: 'solid',
          class: 'text-[color:var(--_ods-nx-button-neutral-text,var(--ui-text-inverted))] bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] hover:bg-[color:var(--_ods-nx-button-neutral-hover,color-mix(in_oklab,var(--ui-bg-inverted)_90%,transparent))] active:bg-[color:var(--_ods-nx-button-neutral-pressed,color-mix(in_oklab,var(--ui-bg-inverted)_90%,transparent))] disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] aria-disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))]',
        },
        {
          color: 'neutral',
          variant: 'outline',
          class: `text-[color:var(--_ods-nx-button-neutral-text,var(--ui-text))] bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg))] ring-[color:var(--_ods-nx-button-neutral-stroke,var(--ui-border-accented))] hover:bg-[color:var(--_ods-nx-button-neutral-hover,var(--ui-bg-elevated))] active:bg-[color:var(--_ods-nx-button-neutral-pressed,var(--ui-bg-elevated))] disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg))] aria-disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg))] ${FOCUS_EDGE}`,
        },
        {
          color: 'neutral',
          variant: ['soft', 'subtle'],
          class: 'bg-[color:var(--_ods-nx-action-fill,var(--ui-bg-elevated))] hover:bg-[color:var(--_ods-nx-action-hover,color-mix(in_oklab,var(--ui-bg-accented)_75%,transparent))] active:bg-[color:var(--_ods-nx-action-pressed,color-mix(in_oklab,var(--ui-bg-accented)_75%,transparent))] disabled:bg-[color:var(--_ods-nx-action-fill,var(--ui-bg-elevated))] aria-disabled:bg-[color:var(--_ods-nx-action-fill,var(--ui-bg-elevated))]',
        },
        {
          color: 'neutral',
          variant: 'ghost',
          class: `hover:bg-[color:var(--_ods-nx-action-wash,var(--ui-bg-elevated))] active:bg-[color:var(--_ods-nx-action-down,var(--ui-bg-elevated))] ${PLAIN_HOVER}`,
        },
        {
          color: 'neutral',
          variant: 'link',
          class: 'text-[color:var(--_ods-nx-action-text,var(--ui-text-muted))] disabled:text-[color:var(--_ods-nx-action-text,var(--ui-text-muted))] aria-disabled:text-[color:var(--_ods-nx-action-text,var(--ui-text-muted))] hover:bg-[color:var(--_ods-nx-action-wash,transparent)] active:bg-[color:var(--_ods-nx-action-down,transparent)] hover:[text-decoration-line:var(--_ods-nx-button-link-line,none)]',
        },
      ],
    },
    // Nuxt UI's FieldGroup has no slots: a `slots` entry here would drop its layout.
    fieldGroup: { base: 'gap-[var(--_ods-nx-group-gap,normal)]' },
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
          xl: { base: 'h-[var(--_ods-nx-field-h-xl,auto)]' },
        },
      },
      compoundVariants: [
        ...FIELD_COMPOUNDS,
        { variant: LINED, class: { root: LINE, base: FIELD_FOCUS } },
        { variant: ['outline', 'subtle'], class: { base: FIELD_RING } },
        { color: 'error', highlight: true, class: { root: LINE_INVALID } },
      ],
    },
    textarea: {
      slots: {
        base: 'rounded-[var(--_ods-nx-field-radius,calc(var(--ui-radius)*1.5))] placeholder:text-[color:var(--_ods-nx-field-placeholder,var(--ui-text-dimmed))] disabled:opacity-[var(--_ods-nx-field-disabled-opacity,0.75)]',
        leadingIcon: FORCED_ICON,
        trailingIcon: FORCED_ICON,
      },
      variants: {
        color: roleVariants(),
        variant: { outline: `${FIELD_FRAME} ${FIELD_READONLY} text-[color:var(--_ods-nx-field-text,var(--ui-text-highlighted))]` },
        size: AREA_SIZES,
      },
      compoundVariants: [
        ...FIELD_COMPOUNDS,
        { variant: LINED, class: { root: LINE, base: FIELD_FOCUS } },
        { variant: ['outline', 'subtle'], class: { base: FIELD_RING } },
        { color: 'error', highlight: true, class: { root: LINE_INVALID } },
      ],
    },
    select: {
      slots: { base: 'rounded-[var(--_ods-nx-field-radius,calc(var(--ui-radius)*1.5))] disabled:opacity-[var(--_ods-nx-field-disabled-opacity,0.75)]', value: WORDS, placeholder: WORDS, ...PICKER },
      variants: {
        color: roleVariants(),
        variant: {
          outline: `${FIELD_FRAME} text-[color:var(--_ods-nx-field-text,var(--ui-text-highlighted))] hover:bg-[color:var(--_ods-nx-field-bg-hover,var(--ui-bg-elevated))]`,
        },
        size: {
          xs: OPTION_SIZES.xs,
          sm: { base: 'h-[var(--_ods-nx-field-h-sm,auto)] px-[var(--_ods-nx-field-px,--spacing(2.5))]', ...OPTION_SIZES.sm },
          md: { base: 'h-[var(--_ods-nx-field-h-md,auto)] px-[var(--_ods-nx-field-px,--spacing(2.5))]', ...OPTION_SIZES.md },
          lg: { base: 'h-[var(--_ods-nx-field-h-lg,auto)] px-[var(--_ods-nx-field-px,--spacing(3))]', ...OPTION_SIZES.lg },
          xl: { base: 'h-[var(--_ods-nx-field-h-xl,auto)]', ...OPTION_SIZES.xl },
        },
      },
      compoundVariants: [
        ...FIELD_COMPOUNDS,
        { variant: LINED, class: `${LINE} ${FIELD_FOCUS}` },
        { variant: ['outline', 'subtle'], class: FIELD_RING },
        { color: 'error', highlight: true, class: LINE_INVALID },
      ],
    },
    selectMenu: {
      slots: { value: WORDS, placeholder: WORDS, ...PICKER },
      variants: { color: roleVariants(), size: COMBO_SIZES, variant: { outline: `${COMBO} ${COMBO_TRIGGER}` } },
      compoundVariants: [
        { variant: LINED, class: `${LINE} ${FIELD_FOCUS}` },
        { variant: ['outline', 'subtle'], class: FIELD_RING },
        { color: 'error', highlight: true, class: LINE_INVALID },
      ],
    },
    inputMenu: {
      slots: { ...PICKER, tagsItemDeleteIcon: FORCED_ICON, tagsInput: TAG_INPUT },
      variants: { color: roleVariants(), size: COMBO_SIZES, variant: { outline: COMBO } },
      compoundVariants: [
        { variant: LINED, class: { root: LINE, base: FIELD_FOCUS } },
        { variant: ['outline', 'subtle'], class: { base: FIELD_RING } },
        { color: 'error', highlight: true, class: { root: LINE_INVALID } },
      ],
    },
    inputNumber: {
      variants: { color: roleVariants(), size: { sm: 'min-h-[var(--_ods-nx-combo-h-sm,auto)]', md: 'min-h-[var(--_ods-nx-combo-h-md,auto)]', lg: 'min-h-[var(--_ods-nx-combo-h-lg,auto)]', xl: 'min-h-[var(--_ods-nx-combo-h-xl,auto)]' }, variant: { outline: COMBO } },
      compoundVariants: [
        { variant: LINED, class: { root: LINE, base: FIELD_FOCUS } },
        { variant: ['outline', 'subtle'], class: { base: FIELD_RING } },
        { color: 'error', highlight: true, class: { root: LINE_INVALID } },
      ],
    },
    inputTags: {
      slots: { leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON, itemDeleteIcon: FORCED_ICON, input: TAG_INPUT },
      // The frame is under Nuxt UI's highlight and error lines, which the other variants keep.
      variants: { color: roleVariants(), size: TAG_SIZES, variant: { outline: COMBO } },
      compoundVariants: [
        { variant: LINED, class: { root: LINE, base: FIELD_FOCUS } },
        { variant: ['outline', 'subtle'], class: { base: FIELD_RING } },
        { color: 'error', highlight: true, class: { root: LINE_INVALID } },
      ],
    },
    inputDate: { slots: { leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON } },
    inputTime: { slots: { leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON } },
    checkbox: {
      slots: { base: `rounded-[var(--_ods-nx-check-radius,var(--ui-radius))] ${CHECK_BASE} before:[mask:var(--_ods-nx-check-box,none)] [overflow:var(--_ods-nx-check-overflow,hidden)]!`, indicator: FORCED_FILL, label: CHECK_LABEL },
      variants: { color: roleVariants('root'), disabled: { true: { root: DISABLED } } },
      compoundVariants: [
        { indicator: ['start', 'end'], class: { icon: FORCED_MARK } },
        { indicator: 'hidden', class: { root: FORCED_CHECKED, icon: FORCED_ICON } },
        { variant: 'card', indicator: ['start', 'end'], class: { root: CHOICE_EDGE } },
        { variant: 'list', indicator: ['start', 'end'], class: { base: `${FOCUS} ${FOCUS_EDGE}` } },
        {
          indicator: ['start', 'end'],
          class: {
            base: BOX,
            // The tick overshoots its box, as it does on paper.
            indicator: 'after:content-[var(--_ods-nx-check-drawn,none)] after:absolute after:inset-[var(--_ods-nx-check-tick-inset,0px)] after:bg-[color:var(--_ods-nx-check-paint,currentColor)] after:[mask:var(--_ods-nx-check-tick,none)] after:[clip-path:inset(0)] starting:after:[clip-path:inset(0_100%_0_0)] after:transition-[clip-path] after:duration-280 motion-reduce:after:transition-none',
            icon: 'opacity-[var(--_ods-nx-check-icon,1)]',
          },
        },
        { color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-check-fill,var(--_ods-nx-role-ui))] text-[color:var(--_ods-nx-check-on,var(--ui-text-inverted))]' } },
        { color: 'neutral', class: { indicator: 'bg-[color:var(--_ods-nx-check-neutral,var(--ui-bg-inverted))]' } },
      ],
    },
    radioGroup: {
      slots: { base: CHECK_BASE, indicator: `${FORCED_FILL} ${FORCED_DOT}`, icon: FORCED_ICON, label: CHECK_LABEL },
      variants: { color: roleVariants('root'), disabled: { true: { item: DISABLED } } },
      compoundVariants: [
        { indicator: 'hidden', class: { item: FORCED_CHECKED } },
        { variant: 'card', indicator: ['start', 'end'], class: { item: CHOICE_EDGE } },
        { variant: 'list', indicator: ['start', 'end'], class: { base: `${FOCUS} ${FOCUS_EDGE}` } },
        { indicator: ['start', 'end'], class: { base: `${BOX} before:[mask:var(--_ods-nx-check-ring-mask,none)]`, indicator: 'after:[mask:var(--_ods-nx-check-dot,none)] after:scale-[var(--_ods-nx-check-dot-scale,1)]' } },
        { color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-check-fill,var(--_ods-nx-role-ui))] after:bg-[color:var(--_ods-nx-check-on,var(--ui-bg))]' } },
        { color: 'neutral', class: { indicator: 'bg-[color:var(--_ods-nx-check-neutral,var(--ui-bg-inverted))] after:bg-[color:var(--_ods-nx-check-neutral-on,var(--ui-bg))]' } },
      ],
    },
    // A dot of ink sliding along a line: an empty ring when off, filled when on.
    switch: {
      slots: {
        base: `data-[state=unchecked]:bg-[color:var(--_ods-nx-switch-track,var(--ui-bg-accented))] data-[state=unchecked]:border-[color:var(--_ods-nx-switch-stroke,transparent)] ${FORCED_SWITCH} before:content-[var(--_ods-nx-switch-drawn,none)] before:w-full before:-me-[100%] before:h-1.5 before:shrink-0 before:bg-[color:var(--_ods-nx-switch-paint,currentColor)] before:[mask:var(--_ods-nx-switch-line,none)]`,
        thumb: `bg-[color:var(--_ods-nx-switch-thumb,var(--ui-bg))] shadow-[shadow:var(--_ods-nx-switch-thumb-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_THUMB} before:content-[var(--_ods-nx-switch-drawn,none)] before:absolute before:-inset-px before:bg-[color:var(--_ods-nx-switch-paint,currentColor)] before:[mask:var(--_ods-nx-switch-dot,none)]`,
        label: CHECK_LABEL,
      },
      variants: { color: roleVariants('root'), disabled: { true: { root: DISABLED } } },
      compoundVariants: [
        { color: COLORS, class: { base: FOCUS } },
        {
          color: ROLES,
          class: {
            base: 'data-[state=checked]:bg-[color:var(--_ods-nx-switch-fill,var(--_ods-nx-role-ui))]',
            thumb: 'data-[state=checked]:bg-[color:var(--_ods-nx-switch-thumb-on,var(--ui-bg))]',
            icon: 'group-data-[state=checked]:text-[color:var(--_ods-nx-switch-icon-on,var(--_ods-nx-role-ui))]',
          },
        },
        { color: 'neutral', class: { base: 'data-[state=checked]:bg-[color:var(--_ods-nx-switch-neutral,var(--ui-bg-inverted))]', icon: 'group-data-[state=checked]:text-[color:var(--_ods-nx-switch-icon-on,var(--ui-text-highlighted))]' } },
      ],
    },
    card: {
      slots: {
        root: `rounded-[var(--_ods-nx-card-radius,calc(var(--ui-radius)*2))] ${FORCED_EDGE}`,
        header: 'p-[var(--_ods-nx-card-bar-padding,--spacing(4))] sm:px-[var(--_ods-nx-card-bar-padding,--spacing(6))]',
        body: 'p-[var(--_ods-nx-card-padding,--spacing(4))] sm:p-[var(--_ods-nx-card-padding,--spacing(6))]',
        footer: 'p-[var(--_ods-nx-card-bar-padding,--spacing(4))] sm:px-[var(--_ods-nx-card-bar-padding,--spacing(6))]',
      },
      variants: {
        variant: {
          outline: { root: 'bg-[color:var(--_ods-nx-card-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-card-stroke,var(--ui-border))] divide-[color:var(--_ods-nx-card-divider,var(--ui-border))] shadow-[var(--_ods-nx-card-shadow,0_0_#0000)]' },
          subtle: { root: `${NOTE_FRAME} ${NOTE_RING}` },
        },
      },
    },
    badge: {
      slots: { base: `${FORCED_EDGE} ${SIGN}`, leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON },
      variants: {
        color: roleVariants(),
        size: {
          md: { base: 'rounded-[var(--_ods-nx-badge-radius,calc(var(--ui-radius)*1.5))] min-h-[var(--_ods-nx-badge-min-h,auto)] p-[var(--_ods-nx-badge-padding,--spacing(1)_--spacing(2))]' },
        },
      },
      compoundVariants: [
        { color: ROLES, variant: 'solid', class: 'bg-[color:var(--_ods-nx-badge-fill,var(--_ods-nx-role-ui))] text-[color:var(--_ods-nx-badge-on,var(--ui-text-inverted))] [box-shadow:var(--_ods-nx-badge-outline,none)]' },
        { color: ROLES, variant: 'soft', class: 'bg-[color:var(--_ods-nx-badge-soft,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] text-[color:var(--_ods-nx-badge-tint,var(--_ods-nx-role-ui))]' },
        { color: ROLES, variant: 'outline', class: 'ring-[color:var(--_ods-nx-badge-edge,color-mix(in_oklab,var(--_ods-nx-role-ui)_50%,transparent))]' },
        { color: ROLES, variant: 'subtle', class: 'ring-[color:var(--_ods-nx-badge-edge,color-mix(in_oklab,var(--_ods-nx-role-ui)_25%,transparent))] bg-[color:var(--_ods-nx-badge-subtle,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))]' },
        { color: 'neutral', variant: ['soft', 'subtle'], class: 'bg-[color:var(--_ods-nx-badge-plain,var(--ui-bg-elevated))]' },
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
      slots: { root: `rounded-[var(--_ods-nx-alert-radius,calc(var(--ui-radius)*2))] ${FORCED_EDGE} ${SIGN} ${NOTE_FRAME}`, icon: FORCED_ICON, close: NOTE_CLOSE },
      compoundVariants: [
        ...roleCompounds('root'),
        { variant: 'solid', class: { root: `ods-nx-alert-solid ${NOTE_PATTERN}` } },
        { variant: ['outline', 'subtle'], class: { root: NOTE_RING } },
        { color: ROLES, variant: 'solid', class: { root: 'bg-[color:var(--_ods-nx-alert-fill,var(--_ods-nx-role-ui))] text-[color:var(--_ods-nx-alert-on,var(--ui-text-inverted))]' } },
        {
          color: ROLES,
          variant: 'subtle',
          class: { root: 'bg-[color:var(--_ods-nx-alert-soft,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] text-[color:var(--_ods-nx-alert-tint,var(--_ods-nx-role-ui))] ring-[color:var(--_ods-nx-alert-stroke,color-mix(in_oklab,var(--_ods-nx-role-ui)_25%,transparent))]' },
        },
        { color: 'neutral', variant: ['soft', 'subtle'], class: { root: 'bg-[color:var(--_ods-nx-alert-plain,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))]' } },
      ],
    },
    toast: {
      slots: { root: `shadow-[shadow:var(--_ods-nx-popup-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] bg-[color:var(--_ods-nx-toast-bg,var(--ui-bg))] rounded-[var(--_ods-nx-toast-radius,calc(var(--ui-radius)*2))] ${FORCED_EDGE} ${SHEET} ${SIGN}`, icon: FORCED_ICON, close: NOTE_CLOSE },
      variants: { color: roleVariants('root') },
    },
    progress: {
      slots: { base: `bg-[color:var(--_ods-nx-progress-track,var(--ui-bg-accented))] ${FORCED_TRACK}`, indicator: FORCED_FILL },
      variants: { color: roleVariants('root') },
      compoundVariants: [{ color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-progress-fill,var(--_ods-nx-role-ui))]' } }],
    },
    slider: { slots: { track: `bg-[color:var(--_ods-nx-slider-track,var(--ui-bg-accented))] shadow-[var(--_ods-nx-slider-line,0_0_#0000)] ${FORCED_TRACK}`, range: FORCED_FILL, thumb: FORCED_EDGE } },
    pagination: { slots: { item: FORCED_CURRENT } },
    tooltip: {
      slots: {
        content: `${FLOAT} bg-[color:var(--_ods-nx-tooltip-bg,var(--ui-bg))] text-[color:var(--_ods-nx-tooltip-text,var(--ui-text-highlighted))] ring-[color:var(--_ods-nx-tooltip-stroke,var(--ui-border))] rounded-[var(--_ods-nx-tooltip-radius,var(--ui-radius))] shadow-[shadow:var(--_ods-nx-tooltip-shadow,0_1px_3px_0_rgb(0_0_0/0.1),0_1px_2px_-1px_rgb(0_0_0/0.1))] ${FORCED_EDGE}`,
      },
    },
    popover: { slots: { content: POPUP } },
    contextMenu: {
      slots: { content: POPUP, group: 'p-[var(--_ods-nx-popup-padding,--spacing(1))]', item: `${MENU_WASH} min-h-[var(--_ods-nx-option-min-h,auto)]`, itemLeadingIcon: FORCED_ICON, itemTrailingIcon: FORCED_ICON },
      variants: {
        size: OPTION_SIZES,
        active: {
          true: { item: 'before:bg-[color:var(--_ods-nx-option-chosen,var(--ui-bg-elevated))]' },
        },
      },
    },
    dropdownMenu: {
      slots: {
        content: `${FLOAT} bg-[color:var(--_ods-nx-menu-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-menu-stroke,var(--ui-border))] rounded-[var(--_ods-nx-menu-radius,calc(var(--ui-radius)*1.5))] shadow-[shadow:var(--_ods-nx-menu-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_EDGE} ${SHEET}`,
        group: 'p-[var(--_ods-nx-menu-padding,--spacing(1))]',
        item: `before:rounded-[var(--_ods-nx-menu-item-radius,calc(var(--ui-radius)*1.5))] ${MENU_WASH}`,
        itemLeadingIcon: FORCED_ICON,
        itemTrailingIcon: FORCED_ICON,
      },
      variants: {
        active: {
          true: { item: `${FORCED_ACTIVE} before:bg-[color:var(--_ods-nx-option-chosen,var(--ui-bg-elevated))]` },
          false: { item: 'text-[color:var(--_ods-nx-menu-item-text,var(--ui-text))] data-highlighted:text-[color:var(--_ods-nx-menu-item-text-hover,var(--ui-text-highlighted))] data-highlighted:before:bg-[color:var(--_ods-nx-menu-item-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))]' },
        },
        size: {
          md: { item: 'min-h-[var(--_ods-nx-menu-item-min-h,auto)] py-[var(--_ods-nx-menu-item-py,--spacing(1.5))] px-[var(--_ods-nx-menu-item-px,--spacing(1.5))]' },
        },
      },
    },
    listbox: {
      slots: { root: '[border-image:var(--_ods-nx-option-frame,none)] rounded-[var(--_ods-nx-option-frame-radius,calc(var(--ui-radius)*2))] ring-[length:var(--_ods-nx-option-ring,1px)]', item: OPTION, itemLeadingIcon: FORCED_ICON, itemTrailingIcon: FORCED_ICON },
      variants: { size: OPTION_SIZES },
      compoundVariants: [{ color: 'error', highlight: true, class: { root: '[border-image:var(--_ods-nx-option-frame-error,none)]' } }],
    },
    commandPalette: { slots: { item: OPTION, itemLeadingIcon: FORCED_ICON, itemTrailingIcon: FORCED_ICON }, variants: { size: OPTION_SIZES } },
    navigationMenu: {
      slots: {
        link: 'before:[mask:var(--_ods-nx-nav-wash,none)] focus-visible:before:[mask:none] min-h-[var(--_ods-nx-nav-min-h,auto)] forced-colors:aria-[current=page]:[text-decoration-line:var(--_ods-nx-nav-forced,none)]',
        childLink: 'before:[mask:var(--_ods-nx-nav-wash,none)] focus-visible:before:[mask:none] forced-colors:aria-[current=page]:[text-decoration-line:var(--_ods-nx-nav-forced,none)]',
        viewport: POPUP,
      },
      variants: {
        active: {
          true: { childLink: 'before:bg-[color:var(--_ods-nx-nav-active,var(--ui-bg-elevated))]' },
          false: { childLink: 'hover:before:bg-[color:var(--_ods-nx-nav-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))]' },
        },
      },
      compoundVariants: [
        { disabled: false, active: false, variant: 'pill', class: { link: 'hover:before:bg-[color:var(--_ods-nx-nav-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))]' } },
        { disabled: false, active: false, variant: 'pill', orientation: 'horizontal', class: { link: 'data-[state=open]:before:bg-[color:var(--_ods-nx-nav-open,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))]' } },
        { variant: 'pill', active: true, highlight: false, class: { link: 'before:bg-[color:var(--_ods-nx-nav-active,var(--ui-bg-elevated))]' } },
        { orientation: 'horizontal', highlight: true, class: { link: 'after:h-[var(--_ods-nx-nav-line,1px)] after:[mask:var(--_ods-nx-nav-stroke,none)]' } },
      ],
    },
    modal: {
      slots: {
        content: `${PANEL} bg-[color:var(--_ods-nx-dialog-bg,var(--ui-bg))] divide-[color:var(--_ods-nx-dialog-divider,var(--ui-border))] ${FORCED_EDGE}`,
        title: 'text-[color:var(--_ods-nx-dialog-title,var(--ui-text-highlighted))]',
        footer: 'gap-[var(--_ods-nx-dialog-actions-gap,--spacing(1.5))]',
        close: CLOSE,
      },
      variants: {
        overlay: { true: { overlay: `${PANEL} bg-[color:var(--_ods-nx-dialog-overlay,color-mix(in_oklab,var(--ui-bg-elevated)_75%,transparent))]` } },
        fullscreen: {
          false: { content: 'rounded-[var(--_ods-nx-dialog-radius,calc(var(--ui-radius)*2))] ring-[color:var(--_ods-nx-dialog-stroke,var(--ui-border))] shadow-[shadow:var(--_ods-nx-dialog-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] [border-image:var(--_ods-nx-dialog-frame,none)] ring-[length:var(--_ods-nx-popup-ring,1px)]' },
        },
      },
    },
    // A side sheet shows the one frame edge that crosses the page; the others are drawn off screen.
    slideover: {
      slots: {
        overlay: `${PANEL} bg-[color:var(--_ods-nx-panel-overlay,color-mix(in_oklab,var(--ui-bg-elevated)_75%,transparent))]`,
        content: `${PANEL} sm:ring-[length:var(--_ods-nx-slideover-ring,1px)] sm:shadow-[shadow:var(--_ods-nx-panel-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_EDGE}`,
        footer: 'gap-[var(--_ods-nx-slideover-gap,--spacing(1.5))]',
        close: CLOSE,
      },
      variants: {
        side: {
          top: { content: '[border-image:var(--_ods-nx-slideover-top,none)]' },
          right: { content: '[border-image:var(--_ods-nx-slideover-right,none)]' },
          bottom: { content: '[border-image:var(--_ods-nx-slideover-bottom,none)]' },
          left: { content: '[border-image:var(--_ods-nx-slideover-left,none)]' },
        },
        inset: { true: { content: '[border-image:var(--_ods-nx-popup-frame,none)] rounded-[var(--_ods-nx-slideover-radius,calc(var(--ui-radius)*2))]' } },
      },
    },
    // Pill tabs are a segmented control in one frame; link tabs are underlined with a short pen stroke.
    tabs: {
      slots: {
        list: TABS_PADDING,
        leadingIcon: FORCED_ICON,
        trigger: 'rounded-[var(--_ods-nx-tabs-radius,calc(var(--ui-radius)*1.5))] min-h-[var(--_ods-nx-tabs-min-h,auto)] data-[state=inactive]:text-[color:var(--_ods-nx-tabs-text,var(--ui-text-muted))] hover:data-[state=inactive]:not-disabled:text-[color:var(--_ods-nx-tabs-text-hover,var(--ui-text))] hover:data-[state=inactive]:not-disabled:bg-[color:var(--_ods-nx-tabs-hover,transparent)]',
      },
      variants: {
        color: roleVariants('root'),
        variant: {
          pill: {
            list: 'bg-[color:var(--_ods-nx-tabs-track,var(--ui-bg-elevated))] rounded-[var(--_ods-nx-tabs-track-radius,calc(var(--ui-radius)*2))] [border-image:var(--_ods-nx-tabs-frame,none)]',
            indicator: `rounded-[var(--_ods-nx-tabs-radius,calc(var(--ui-radius)*1.5))] shadow-[shadow:var(--_ods-nx-tabs-thumb-shadow,0_1px_2px_0_rgb(0_0_0/0.05))] ${FORCED_TAB}`,
          },
          link: { indicator: FORCED_FILL },
        },
      },
      compoundVariants: [
        { variant: 'pill', orientation: 'horizontal', class: { indicator: TABS_INSET_Y } },
        { variant: 'pill', orientation: 'vertical', class: { indicator: TABS_INSET_X } },
        { variant: 'link', orientation: 'horizontal', class: { indicator: `${FORCED_LINK_TAB_Y} h-[var(--_ods-nx-tabs-line,1px)] -bottom-[var(--_ods-nx-tabs-line-offset,1px)] [mask:var(--_ods-nx-tabs-stroke,none)]` } },
        { variant: 'link', orientation: 'vertical', class: { indicator: `${FORCED_LINK_TAB_X} w-[var(--_ods-nx-tabs-line-x,1px)]` } },
        {
          color: [...ROLES, 'neutral'],
          variant: 'pill',
          class: {
            indicator: 'bg-[color:var(--_ods-nx-tabs-thumb,var(--_ods-nx-role-ui))]',
            trigger: `data-[state=active]:text-[color:var(--_ods-nx-tabs-thumb-text,var(--ui-text-inverted))] ${FOCUS}`,
          },
        },
        { color: [...ROLES, 'neutral'], variant: 'link', class: { trigger: FOCUS } },
      ],
    },
  },
}

export default inkSkin
