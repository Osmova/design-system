import type { NuxtUiSkin } from '../index.js'
import { ROLE_COLORS, roleCompounds, roleVariants } from './roles.js'
import { AREA_SIZES, CHECK_BASE, CHECK_LABEL, CHOICE_EDGE, CLOSE, COMBO, COMBO_TRIGGER, DISABLED, DISABLED_ITEM, FIELD_FRAME, FIELD_INVALID, FIELD_READONLY, FLOAT, FOCUS, FOCUS_EDGE, FORCED_ACTIVE, FORCED_CHECKED, FORCED_CURRENT, FORCED_DOT, FORCED_EDGE, FORCED_FILL, FORCED_ICON, FORCED_LINK_TAB_X, FORCED_LINK_TAB_Y, FORCED_MARK, FORCED_SWITCH, FORCED_TAB, FORCED_THUMB, FORCED_TRACK, ITEM_STATES, MARK, NOTE_CLOSE, PANEL, PLAIN, PLAIN_DARK, PLAIN_HOVER, SQUARE, TABS_INSET_X, TABS_INSET_Y, TABS_PADDING, TAG_INPUT, TAG_SIZES } from './shared.js'

// Zen variant skin. Variable-first, as `default.ts`: unprefixed classes read
// `--_ods-nx-<component>-<property>` with Nuxt UI's own value as fallback; `zen.css` sets the variables
// under [data-ods-variant=zen]. Where another skin sets the same property, the class string is that
// skin's, character for character, so merging both keeps each (the coexistence rule).
// Class strings stay literal: Tailwind scans this file.

const ROLES = [...ROLE_COLORS]

// Relief: a raised part rises further under the pointer and sinks when pressed or chosen; a disabled one lies flat.
const KEY = 'shadow-[var(--_ods-nx-button-solid-shadow,0_0_#0000)] hover:shadow-[var(--_ods-nx-button-solid-shadow-hover,0_0_#0000)] active:shadow-[var(--_ods-nx-button-press,0_0_#0000)] disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)] aria-disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)]'
const NEUTRAL_KEY = 'shadow-[var(--_ods-nx-button-neutral-shadow,0_0_#0000)] hover:shadow-[var(--_ods-nx-button-neutral-shadow-hover,0_0_#0000)] active:shadow-[var(--_ods-nx-button-press,0_0_#0000)] disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)] aria-disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)]'
const FLAT_PRESS = 'shadow-[var(--_ods-nx-button-flat-shadow,0_0_#0000)] active:shadow-[var(--_ods-nx-button-press,0_0_#0000)] disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)] aria-disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)]'
// shadcn gives its outline buttons a resting shadow, which stays the fallback here.
const OUTLINE_PRESS = 'hover:shadow-[var(--_ods-nx-button-outline-lift,var(--_ods-nx-button-outline-shadow,0_0_#0000))] shadow-[var(--_ods-nx-button-outline-shadow,0_0_#0000)] active:shadow-[var(--_ods-nx-button-press,var(--_ods-nx-button-outline-shadow,0_0_#0000))] disabled:shadow-[var(--_ods-nx-button-disabled-shadow,var(--_ods-nx-button-outline-shadow,0_0_#0000))] aria-disabled:shadow-[var(--_ods-nx-button-disabled-shadow,var(--_ods-nx-button-outline-shadow,0_0_#0000))]'
// A pale raised action, beside the flat soft one.
const SUBTLE_KEY = 'shadow-[var(--_ods-nx-button-subtle-shadow,0_0_#0000)] hover:shadow-[var(--_ods-nx-button-subtle-lift,0_0_#0000)] active:shadow-[var(--_ods-nx-button-press,0_0_#0000)] disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)] aria-disabled:shadow-[var(--_ods-nx-button-disabled-shadow,0_0_#0000)]'
const CHECK_WELL = 'bg-[color:var(--_ods-nx-check-bg,transparent)] shadow-[var(--_ods-nx-check-well,0_0_#0000)]'
const COMBO_LIFT = 'hover:not-disabled:not-has-disabled:shadow-[var(--_ods-nx-combo-lift,var(--_ods-nx-combo-shadow,0_0_#0000))]'
const CHECK_SINK = 'shadow-[var(--_ods-nx-check-sink,0_0_#0000)]'
// An edge drawn only under increased contrast.
const FILL_EDGE = 'border-[length:var(--_ods-nx-button-fill-edge,0px)] border-[color:var(--_ods-nx-button-edge-stroke,currentColor)]'

const MOTION = 'transition-[var(--_ods-nx-motion-properties,color,background-color,border-color,outline-color,text-decoration-color,fill,stroke)] duration-[var(--_ods-nx-motion-duration,150ms)]'
const LIFT = 'hover:shadow-[var(--_ods-nx-button-lift,0_0_#0000)]'

const FIELD = `${MOTION} hover:not-disabled:shadow-[var(--_ods-nx-field-lift,0_0_#0000)] focus:shadow-[var(--_ods-nx-field-focus,0_0_#0000)] aria-expanded:shadow-[var(--_ods-nx-field-focus,0_0_#0000)]`
// The frame that has a shadow at rest keeps it in a variant without these two.
const FRAMED = `${FIELD_FRAME} hover:not-disabled:shadow-[var(--_ods-nx-field-lift,var(--_ods-nx-field-shadow,0_0_#0000))] focus:shadow-[var(--_ods-nx-field-focus,var(--_ods-nx-field-shadow,0_0_#0000))] aria-expanded:shadow-[var(--_ods-nx-field-focus,var(--_ods-nx-field-shadow,0_0_#0000))]`
const CHOICE = `${MOTION} hover:not-disabled:shadow-[var(--_ods-nx-check-lift,0_0_#0000)] active:not-disabled:shadow-[var(--_ods-nx-button-press,0_0_#0000)]`
// Muted text loses its contrast on the chosen fill: everything on it takes the main text colour.
const ON_CHOSEN = 'aria-selected:[--ui-text-muted:var(--_ods-nx-chosen-text,inherit)] aria-selected:[--ui-text-dimmed:var(--_ods-nx-chosen-text,inherit)] aria-selected:[--ui-text-toned:var(--_ods-nx-chosen-text,inherit)] data-[state=checked]:[--ui-text-muted:var(--_ods-nx-chosen-text,inherit)] data-[state=checked]:[--ui-text-dimmed:var(--_ods-nx-chosen-text,inherit)] data-[state=checked]:[--ui-text-toned:var(--_ods-nx-chosen-text,inherit)]'
const ON_ROW = 'data-[selected=true]:[--ui-text-muted:var(--_ods-nx-chosen-text,inherit)] data-[selected=true]:[--ui-text-dimmed:var(--_ods-nx-chosen-text,inherit)] data-[selected=true]:[--ui-text-toned:var(--_ods-nx-chosen-text,inherit)]'
const ON_PAGE = '[--ui-text-muted:var(--_ods-nx-chosen-text,inherit)] [--ui-text-dimmed:var(--_ods-nx-chosen-text,inherit)] [--ui-text-toned:var(--_ods-nx-chosen-text,inherit)]'
// `shadow-[shadow:…]` where Nuxt UI sets a shadow of its own: without the hint twMerge reads a colour and keeps both.
const CURRENT = `shadow-[var(--_ods-nx-nav-current,0_0_#0000)] bg-[color:var(--_ods-nx-nav-current-bg,transparent)] font-[number:var(--_ods-nx-nav-current-weight,500)] ${ON_PAGE}`
// The chosen item stays the chosen one under the pointer.
const CHOSEN_HOVER = 'aria-selected:data-highlighted:not-data-disabled:before:bg-[color:var(--_ods-nx-item-chosen-hover,var(--_ods-nx-popup-item-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent)))] data-[state=checked]:data-highlighted:not-data-disabled:before:bg-[color:var(--_ods-nx-item-chosen-hover,var(--_ods-nx-popup-item-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent)))]'
const ACTIVE = 'before:bg-[color:var(--_ods-nx-option-chosen,var(--ui-bg-elevated))]'
const ACTIVE_TEXT = `data-highlighted:before:bg-[color:var(--_ods-nx-item-chosen-hover,var(--_ods-nx-popup-item-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent)))] font-[number:var(--_ods-nx-item-active-weight,400)] ${ON_PAGE}`
const MENU = `ods-nx-floating-surface ${FLOAT} bg-[color:var(--_ods-nx-menu-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-menu-stroke,var(--ui-border))] rounded-[var(--_ods-nx-menu-radius,calc(var(--ui-radius)*1.5))] shadow-[shadow:var(--_ods-nx-menu-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_EDGE}`
const POPUP = `ods-nx-floating-surface ${FLOAT} bg-[color:var(--_ods-nx-popup-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-popup-stroke,var(--ui-border))] rounded-[var(--_ods-nx-popup-radius,calc(var(--ui-radius)*1.5))] shadow-[shadow:var(--_ods-nx-popup-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_EDGE}`
const ITEM = `${DISABLED_ITEM} rounded-[var(--_ods-nx-item-frame-radius,0px)] duration-[var(--_ods-nx-motion-duration,150ms)] before:duration-[var(--_ods-nx-motion-duration,150ms)] ${ITEM_STATES} ${CHOSEN_HOVER} ${ON_CHOSEN} active:not-data-disabled:before:shadow-[var(--_ods-nx-button-press,0_0_#0000)]`
const OPTIONS = { item: `${ITEM} before:rounded-[var(--_ods-nx-popup-item-radius,calc(var(--ui-radius)*1.5))]`, itemLeadingIcon: FORCED_ICON, itemTrailingIcon: FORCED_ICON }
const OPTION_SIZE = 'px-[var(--_ods-nx-popup-item-px,--spacing(1.5))]'
const ROW = `${MOTION} [&:focus-visible]:[outline-style:var(--_ods-nx-nav-focus,none)] focus-visible:before:outline-[length:var(--_ods-nx-nav-inner,3px)] rounded-[var(--_ods-nx-popup-item-radius,0px)] hover:not-aria-disabled:bg-[color:var(--_ods-nx-row-hover,transparent)] active:not-aria-disabled:shadow-[var(--_ods-nx-button-press,0_0_#0000)] data-[state=open]:bg-[color:var(--_ods-nx-row-open,transparent)]`
// The fields no other skin paints.
const WELL_INVALID = 'ring-[color:var(--_ods-nx-well-invalid,var(--ui-error))]'
// A combo's outline has a stroke of its own in ink, which draws the error with its frame: here a second line says it.
const COMBO_ERROR = [
  { variant: 'outline', color: 'error', highlight: true, class: 'inset-ring-[length:var(--_ods-nx-combo-invalid-line,0px)] inset-ring-[color:var(--_ods-nx-well-invalid,transparent)]' },
  { variant: ['soft', 'subtle', 'ghost', 'none'], color: 'error', highlight: true, class: WELL_INVALID },
]
const WELL = 'bg-[color:var(--_ods-nx-well-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-well-stroke,var(--ui-border-accented))] shadow-[var(--_ods-nx-well-shadow,0_0_#0000)] rounded-[var(--_ods-nx-well-radius,calc(var(--ui-radius)*1.5))] hover:not-disabled:not-has-disabled:shadow-[var(--_ods-nx-well-lift,var(--_ods-nx-well-shadow,0_0_#0000))]'
// A listbox has no fill of its own in Nuxt UI, and a wider radius.
const LIST_WELL = 'bg-[color:var(--_ods-nx-well-bg,transparent)] ring-[color:var(--_ods-nx-well-stroke,var(--ui-border))] shadow-[var(--_ods-nx-well-shadow,0_0_#0000)] rounded-[var(--_ods-nx-option-frame-radius,calc(var(--ui-radius)*2))] hover:not-disabled:not-has-disabled:shadow-[var(--_ods-nx-well-lift,var(--_ods-nx-well-shadow,0_0_#0000))]'
// The outline frame comes before Nuxt UI's highlight compounds.
const WELLS = { variants: { variant: { outline: WELL } }, compoundVariants: [{ color: 'error', highlight: true, class: WELL_INVALID }] }
// A choice card is a raised part that goes down when chosen; a row of joined ones keeps its pale lines.
// A card without a tick keeps the page's own border colour in ink: a name of its own.
const CHOICE_EDGE_PLAIN = 'border-[color:var(--_ods-nx-choice-plain-stroke,var(--ui-border))] hover:not-has-disabled:not-has-aria-disabled:not-has-focus-visible:not-has-data-[state=checked]:border-[color:var(--_ods-nx-choice-plain-stroke,var(--ui-border-accented))]'
const CHOICE_CARD = `bg-[color:var(--_ods-nx-choice-bg,transparent)] shadow-[var(--_ods-nx-choice-shadow,0_0_#0000)] hover:not-has-disabled:not-has-aria-disabled:not-has-focus-visible:not-has-data-[state=checked]:bg-[color:var(--_ods-nx-choice-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))] hover:not-has-disabled:not-has-aria-disabled:not-has-focus-visible:not-has-data-[state=checked]:shadow-[var(--_ods-nx-choice-lift,0_0_#0000)]`
const CHOICE_ROW = 'hover:not-has-disabled:not-has-aria-disabled:not-has-focus-visible:not-has-data-[state=checked]:bg-[color:var(--_ods-nx-choice-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))]'
const CHOICE_DOWN = 'has-data-[state=checked]:shadow-[var(--_ods-nx-choice-press,0_0_#0000)] has-data-[state=checked]:[--ui-text-muted:var(--_ods-nx-chosen-text,inherit)] has-data-[state=checked]:[--ui-text-dimmed:var(--_ods-nx-chosen-text,inherit)] has-data-[state=checked]:[--ui-text-toned:var(--_ods-nx-chosen-text,inherit)]'
const CHOICE_ROLE = 'has-data-[state=checked]:bg-[color:var(--_ods-nx-choice-chosen,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] has-data-[state=checked]:border-[color:var(--_ods-nx-choice-chosen-stroke,color-mix(in_oklab,var(--_ods-nx-role-ui)_50%,transparent))]'
const CHOICE_NEUTRAL = 'has-data-[state=checked]:bg-[color:var(--_ods-nx-choice-chosen,var(--ui-bg-elevated))] has-data-[state=checked]:border-[color:var(--_ods-nx-choice-chosen-stroke,color-mix(in_oklab,var(--ui-border-inverted)_50%,transparent))]'
const TILE = 'ods-nx-tile-lift transition-[var(--_ods-nx-tile-motion,var(--_ods-nx-motion-properties,color,background-color,border-color,outline-color,text-decoration-color,fill,stroke))] duration-[var(--_ods-nx-motion-duration,150ms)] hover:shadow-[var(--_ods-nx-card-lift,0_0_#0000)] active:shadow-[var(--_ods-nx-button-press,0_0_#0000)]'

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
        { variant: ['soft', 'ghost', 'link'], class: LIFT },
        { variant: ['ghost', 'link'], class: PLAIN },
        { variant: 'outline', color: ROLES, class: 'dark:disabled:bg-[color:var(--_ods-nx-button-outline-fill,transparent)] dark:aria-disabled:bg-[color:var(--_ods-nx-button-outline-fill,transparent)]' },
        { variant: 'ghost', color: ROLES, class: PLAIN_DARK },
        { variant: 'subtle', color: ROLES, class: 'ring-[color:var(--_ods-nx-button-subtle-stroke,color-mix(in_oklab,var(--_ods-nx-role-ui)_25%,transparent))]' },
        {
          color: ROLES,
          variant: 'solid',
          class: `text-[color:var(--_ods-nx-button-solid-text,var(--ui-text-inverted))] bg-[color:var(--_ods-nx-button-solid-fill,var(--_ods-nx-role-ui))] hover:bg-[color:var(--_ods-nx-button-solid-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_75%,transparent))] active:bg-[color:var(--_ods-nx-button-solid-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_75%,transparent))] disabled:bg-[color:var(--_ods-nx-button-solid-fill,var(--_ods-nx-role-ui))] aria-disabled:bg-[color:var(--_ods-nx-button-solid-fill,var(--_ods-nx-role-ui))] ${KEY} ${FILL_EDGE}`,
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
          class: `text-[color:var(--_ods-nx-action-text,var(--_ods-nx-role-ui))] bg-[color:var(--_ods-nx-action-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] hover:bg-[color:var(--_ods-nx-action-hover,color-mix(in_oklab,var(--_ods-nx-role-ui)_15%,transparent))] active:bg-[color:var(--_ods-nx-action-pressed,color-mix(in_oklab,var(--_ods-nx-role-ui)_15%,transparent))] disabled:bg-[color:var(--_ods-nx-action-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] aria-disabled:bg-[color:var(--_ods-nx-action-fill,color-mix(in_oklab,var(--_ods-nx-role-ui)_10%,transparent))] ${SUBTLE_KEY}`,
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
          class: `text-[color:var(--_ods-nx-action-text,var(--ui-text))] hover:bg-[color:var(--_ods-nx-action-wash,var(--ui-bg-elevated))] active:bg-[color:var(--_ods-nx-action-down,var(--ui-bg-elevated))] ${PLAIN_HOVER}`,
        },
        {
          color: 'neutral',
          variant: 'link',
          class: 'text-[color:var(--_ods-nx-action-text,var(--ui-text-muted))] disabled:text-[color:var(--_ods-nx-action-text,var(--ui-text-muted))] aria-disabled:text-[color:var(--_ods-nx-action-text,var(--ui-text-muted))] hover:bg-[color:var(--_ods-nx-action-wash,transparent)] active:bg-[color:var(--_ods-nx-action-down,transparent)] hover:[text-decoration-line:var(--_ods-nx-button-link-line,none)]',
        },
        { color: 'neutral', variant: ['soft', 'ghost', 'link'], class: FLAT_PRESS },
        { color: 'neutral', variant: 'subtle', class: SUBTLE_KEY },
        { color: 'neutral', variant: 'soft', class: FILL_EDGE },
        { color: 'neutral', variant: 'subtle', class: 'ring-[color:var(--_ods-nx-button-subtle-stroke,var(--ui-border-accented))]' },
        // Neutral solid and outline share the control frame, like the native and Quasar neutral button.
        {
          color: 'neutral',
          variant: 'solid',
          class: `text-[color:var(--_ods-nx-button-neutral-text,var(--ui-text-inverted))] bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] hover:bg-[color:var(--_ods-nx-button-neutral-hover,color-mix(in_oklab,var(--ui-bg-inverted)_90%,transparent))] active:bg-[color:var(--_ods-nx-button-neutral-pressed,color-mix(in_oklab,var(--ui-bg-inverted)_90%,transparent))] disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] aria-disabled:bg-[color:var(--_ods-nx-button-neutral-fill,var(--ui-bg-inverted))] border-[length:var(--_ods-nx-button-neutral-border,0px)] border-[color:var(--_ods-nx-button-neutral-stroke,currentColor)] ${NEUTRAL_KEY}`,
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
        variant: { outline: `${FRAMED} ${FIELD_READONLY} text-[color:var(--_ods-nx-field-text,var(--ui-text-highlighted))]` },
        size: {
          sm: { base: 'h-[var(--_ods-nx-field-h-sm,auto)] px-[var(--_ods-nx-field-px,--spacing(2.5))]' },
          md: { base: 'h-[var(--_ods-nx-field-h-md,auto)] px-[var(--_ods-nx-field-px,--spacing(2.5))]' },
          lg: { base: 'h-[var(--_ods-nx-field-h-lg,auto)] px-[var(--_ods-nx-field-px,--spacing(3))]' },
          xl: { base: 'h-[var(--_ods-nx-field-h-xl,auto)]' },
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
        variant: { outline: `${FRAMED} ${FIELD_READONLY} text-[color:var(--_ods-nx-field-text,var(--ui-text-highlighted))]` },
        size: AREA_SIZES,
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
          outline: `${FRAMED} text-[color:var(--_ods-nx-field-text,var(--ui-text-highlighted))] hover:bg-[color:var(--_ods-nx-field-bg-hover,var(--ui-bg-elevated))]`,
        },
        size: {
          sm: { base: 'h-[var(--_ods-nx-field-h-sm,auto)] px-[var(--_ods-nx-field-px,--spacing(2.5))]' },
          md: { base: 'h-[var(--_ods-nx-field-h-md,auto)] px-[var(--_ods-nx-field-px,--spacing(2.5))]', item: OPTION_SIZE },
          lg: { base: 'h-[var(--_ods-nx-field-h-lg,auto)] px-[var(--_ods-nx-field-px,--spacing(3))]' },
          xl: { base: 'h-[var(--_ods-nx-field-h-xl,auto)]' },
        },
      },
      compoundVariants: [
        { variant: ['outline', 'subtle', 'soft', 'ghost'], class: FOCUS },
        { variant: ['outline', 'subtle'], class: FOCUS_EDGE },
        { color: 'error', highlight: true, class: FIELD_INVALID },
      ],
    },
    selectMenu: {
      slots: { leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON, content: POPUP, ...OPTIONS },
      variants: { size: { sm: { base: 'min-h-[var(--_ods-nx-combo-h-sm,auto)]' }, md: { base: 'min-h-[var(--_ods-nx-combo-h-md,auto)]', item: OPTION_SIZE }, lg: { base: 'min-h-[var(--_ods-nx-combo-h-lg,auto)]' }, xl: { base: 'min-h-[var(--_ods-nx-combo-h-xl,auto)]' } }, variant: { outline: `${COMBO} ${COMBO_TRIGGER} ${COMBO_LIFT}` } },
      compoundVariants: COMBO_ERROR,
    },
    inputMenu: {
      slots: { leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON, content: POPUP, ...OPTIONS, tagsItemDeleteIcon: FORCED_ICON, tagsInput: TAG_INPUT },
      variants: { size: { sm: { base: 'min-h-[var(--_ods-nx-combo-h-sm,auto)]' }, md: { base: 'min-h-[var(--_ods-nx-combo-h-md,auto)]', item: OPTION_SIZE }, lg: { base: 'min-h-[var(--_ods-nx-combo-h-lg,auto)]' }, xl: { base: 'min-h-[var(--_ods-nx-combo-h-xl,auto)]' } }, variant: { outline: `${COMBO} ${COMBO_LIFT}` } },
      compoundVariants: COMBO_ERROR,
    },
    inputNumber: {
      variants: { size: { sm: 'min-h-[var(--_ods-nx-combo-h-sm,auto)]', md: 'min-h-[var(--_ods-nx-combo-h-md,auto)]', lg: 'min-h-[var(--_ods-nx-combo-h-lg,auto)]', xl: 'min-h-[var(--_ods-nx-combo-h-xl,auto)]' }, variant: { outline: `${COMBO} ${COMBO_LIFT}` } },
      compoundVariants: COMBO_ERROR,
    },
    inputTags: { slots: { leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON, itemDeleteIcon: FORCED_ICON, input: TAG_INPUT }, variants: { size: TAG_SIZES, variant: { outline: `${COMBO} ${COMBO_LIFT}` } }, compoundVariants: [{ color: 'error', highlight: true, class: WELL_INVALID }] },
    inputDate: { slots: { leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON }, ...WELLS },
    inputTime: { slots: { leadingIcon: FORCED_ICON, trailingIcon: FORCED_ICON }, ...WELLS },
    pinInput: { ...WELLS, slots: { base: 'rounded-[var(--_ods-nx-pin-radius,calc(var(--ui-radius)*1.5))]' }, variants: { variant: { outline: WELL.replace(/ rounded-\S+/, '') } } },
    contextMenu: { slots: { content: POPUP, ...OPTIONS }, variants: { active: { true: { item: `${ACTIVE} ${ACTIVE_TEXT}` } }, size: { md: { item: OPTION_SIZE } } } },
    popover: { slots: { content: POPUP } },
    listbox: { slots: { root: LIST_WELL, ...OPTIONS }, variants: { size: { md: { item: OPTION_SIZE } } } },
    commandPalette: { slots: OPTIONS, variants: { active: { true: { item: `before:bg-[color:var(--_ods-nx-item-active,var(--ui-bg-elevated))] ${ACTIVE_TEXT}` } } } },
    checkbox: {
      slots: { base: `rounded-[var(--_ods-nx-check-radius,var(--ui-radius))] ${CHECK_BASE} ${CHECK_WELL} ${CHOICE}`, indicator: `${FORCED_FILL} ${CHECK_SINK} rounded-[var(--_ods-nx-check-mark-radius,0px)]`, label: CHECK_LABEL },
      variants: { color: roleVariants('root'), disabled: { true: { root: DISABLED } } },
      compoundVariants: [
        { variant: 'card', indicator: ['start', 'end'], class: { root: CHOICE_EDGE } },
        { variant: 'card', indicator: 'hidden', class: { root: CHOICE_EDGE_PLAIN } },
        { variant: 'card', class: { root: `${CHOICE_CARD} ${CHOICE_DOWN}` } },
        { variant: 'card', color: ROLES, class: { root: CHOICE_ROLE } },
        { variant: 'card', color: 'neutral', class: { root: CHOICE_NEUTRAL } },
        { indicator: ['start', 'end'], class: { icon: FORCED_MARK } },
        { indicator: 'hidden', class: { root: FORCED_CHECKED, icon: FORCED_ICON } },
        { variant: 'list', indicator: ['start', 'end'], class: { base: `${FOCUS} ${FOCUS_EDGE}` } },
        { color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-check-fill,var(--_ods-nx-role-ui))] text-[color:var(--_ods-nx-check-on,var(--ui-text-inverted))]' } },
        { color: 'neutral', class: { indicator: 'bg-[color:var(--_ods-nx-check-neutral,var(--ui-bg-inverted))] text-[color:var(--_ods-nx-check-neutral-text,var(--ui-text-inverted))]' } },
      ],
    },
    radioGroup: {
      slots: { base: `${CHECK_BASE} ${CHECK_WELL} ${CHOICE}`, indicator: `${FORCED_FILL} ${FORCED_DOT} ${CHECK_SINK} rounded-[var(--_ods-nx-check-dot-radius,0px)]`, icon: FORCED_ICON, label: CHECK_LABEL },
      variants: { color: roleVariants('root'), disabled: { true: { item: DISABLED } } },
      compoundVariants: [
        { variant: 'card', indicator: ['start', 'end'], class: { item: CHOICE_EDGE } },
        { variant: 'card', indicator: 'hidden', class: { item: CHOICE_EDGE_PLAIN } },
        { variant: 'card', class: { item: `${CHOICE_CARD} ${CHOICE_DOWN}` } },
        { variant: 'table', class: { item: `${CHOICE_ROW} ${CHOICE_DOWN}` } },
        { variant: ['card', 'table'], color: ROLES, class: { item: CHOICE_ROLE } },
        { variant: ['card', 'table'], color: 'neutral', class: { item: CHOICE_NEUTRAL } },
        { indicator: 'hidden', class: { item: FORCED_CHECKED } },
        { variant: 'list', indicator: ['start', 'end'], class: { base: `${FOCUS} ${FOCUS_EDGE}` } },
        { color: ROLES, class: { indicator: 'bg-[color:var(--_ods-nx-check-fill,var(--_ods-nx-role-ui))] after:bg-[color:var(--_ods-nx-check-on,var(--ui-bg))]' } },
        { color: 'neutral', class: { indicator: 'bg-[color:var(--_ods-nx-check-neutral,var(--ui-bg-inverted))] after:bg-[color:var(--_ods-nx-check-neutral-on,var(--ui-bg))]' } },
      ],
    },
    switch: {
      slots: {
        base: `data-[state=unchecked]:bg-[color:var(--_ods-nx-switch-track,var(--ui-bg-accented))] data-[state=unchecked]:border-[color:var(--_ods-nx-switch-stroke,transparent)] data-[state=checked]:border-[color:var(--_ods-nx-switch-stroke-on,transparent)] shadow-[var(--_ods-nx-switch-well,0_0_#0000)] ${FORCED_SWITCH} ${CHOICE}`,
        thumb: `bg-[color:var(--_ods-nx-switch-thumb,var(--ui-bg))] shadow-[shadow:var(--_ods-nx-switch-thumb-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] data-[state=checked]:shadow-[shadow:var(--_ods-nx-switch-thumb-shadow-on,var(--_ods-nx-switch-thumb-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1)))] ${FORCED_THUMB} duration-[var(--_ods-nx-motion-duration,200ms)]`,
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
        {
          color: 'neutral',
          class: {
            base: 'data-[state=checked]:bg-[color:var(--_ods-nx-switch-neutral,var(--ui-bg-inverted))]',
            thumb: 'data-[state=checked]:bg-[color:var(--_ods-nx-switch-neutral-on,var(--_ods-nx-switch-thumb,var(--ui-bg)))]',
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
      slots: { link: ROW, childLink: ROW, linkLeadingIcon: FORCED_ICON, childLinkIcon: FORCED_ICON, viewport: POPUP },
      variants: { color: roleVariants('root'), active: { true: { link: CURRENT, childLink: CURRENT } } },
      compoundVariants: [
        { active: true, color: ROLES, class: { link: 'text-[color:var(--_ods-nx-nav-current-text,var(--_ods-nx-role-ui))]', linkLeadingIcon: 'text-[color:var(--_ods-nx-nav-current-text,var(--_ods-nx-role-ui))] group-data-[state=open]:text-[color:var(--_ods-nx-nav-current-text,var(--_ods-nx-role-ui))]' } },
      ],
    },
    link: {
      compoundVariants: [{ disabled: false, class: `${MOTION} hover:bg-[color:var(--_ods-nx-row-hover,transparent)] active:bg-[color:var(--_ods-nx-row-open,transparent)] hover:[text-decoration-line:var(--_ods-nx-button-link-line,none)]` }],
    },
    table: {
      slots: {
        tbody: '[&>tr]:data-[selectable=true]:hover:bg-[color:var(--_ods-nx-row-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))]',
        tr: `${MOTION} data-[selected=true]:bg-[color:var(--_ods-nx-row-selected,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))] data-[selected=true]:font-[number:var(--_ods-nx-row-weight,400)] ${ON_ROW}`,
      },
    },
    card: {
      slots: {
        root: `rounded-[var(--_ods-nx-card-radius,calc(var(--ui-radius)*2))] ${FORCED_EDGE} [&:is(a,button,[role=link])]:hover:shadow-[var(--_ods-nx-card-lift,0_0_#0000)] [&:is(a,button,[role=link])]:hover:translate-y-[var(--_ods-nx-card-rise,0px)] [&:is(a,button,[role=link])]:active:shadow-[var(--_ods-nx-button-press,0_0_#0000)] [&:is(a,button,[role=link])]:active:translate-y-[var(--_ods-nx-button-press-shift,0px)] ${MOTION}`,
        header: 'p-[var(--_ods-nx-card-bar-padding,--spacing(4))] sm:px-[var(--_ods-nx-card-bar-padding,--spacing(6))]',
        body: 'p-[var(--_ods-nx-card-padding,--spacing(4))] sm:p-[var(--_ods-nx-card-padding,--spacing(6))]',
        footer: 'p-[var(--_ods-nx-card-bar-padding,--spacing(4))] sm:px-[var(--_ods-nx-card-bar-padding,--spacing(6))]',
      },
      variants: {
        variant: {
          outline: { root: '[&:is(a,button,[role=link])]:hover:bg-[color:var(--_ods-nx-card-hover,var(--ui-bg))] bg-[color:var(--_ods-nx-card-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-card-stroke,var(--ui-border))] divide-[color:var(--_ods-nx-card-divider,var(--ui-border))] shadow-[var(--_ods-nx-card-shadow,0_0_#0000)]' },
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
      slots: { root: `rounded-[var(--_ods-nx-alert-radius,calc(var(--ui-radius)*2))] ${FORCED_EDGE}`, description: 'opacity-[var(--_ods-nx-alert-opacity,0.9)]', icon: FORCED_ICON, close: NOTE_CLOSE },
      compoundVariants: [
        ...roleCompounds('root'),
        { variant: 'solid', class: { root: 'ods-nx-alert-solid' } },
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
    slider: { slots: { track: `shadow-[var(--_ods-nx-slider-line,0_0_#0000)] ${FORCED_TRACK}`, range: FORCED_FILL, thumb: `shadow-[var(--_ods-nx-slider-thumb-shadow,0_0_#0000)] hover:shadow-[var(--_ods-nx-slider-thumb-lift,0_0_#0000)] ${FORCED_EDGE}` } },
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
          true: { item: `${FORCED_ACTIVE} ${ACTIVE} ${ACTIVE_TEXT}` },
          false: { item: 'text-[color:var(--_ods-nx-menu-item-text,var(--ui-text))] data-highlighted:text-[color:var(--_ods-nx-menu-item-text-hover,var(--ui-text-highlighted))] data-highlighted:before:bg-[color:var(--_ods-nx-menu-item-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))]' },
        },
        size: {
          md: { item: 'min-h-[var(--_ods-nx-menu-item-min-h,auto)] py-[var(--_ods-nx-menu-item-py,--spacing(1.5))] px-[var(--_ods-nx-menu-item-px,--spacing(1.5))]' },
        },
      },
    },
    toast: {
      slots: {
        root: `ods-nx-floating-surface bg-[color:var(--_ods-nx-toast-bg,var(--ui-bg))] rounded-[var(--_ods-nx-toast-radius,calc(var(--ui-radius)*2))] ring-[color:var(--_ods-nx-popup-stroke,var(--ui-border))] shadow-[shadow:var(--_ods-nx-popup-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_EDGE}`,
        title: 'text-[color:var(--_ods-nx-panel-title,var(--ui-text-highlighted))]',
        icon: FORCED_ICON,
        close: NOTE_CLOSE,
      },
    },
    slideover: {
      slots: {
        overlay: `${PANEL} bg-[color:var(--_ods-nx-panel-overlay,color-mix(in_oklab,var(--ui-bg-elevated)_75%,transparent))]`,
        content: `ods-nx-floating-surface ${PANEL} bg-[color:var(--_ods-nx-panel-bg,var(--ui-bg))] divide-[color:var(--_ods-nx-panel-divider,var(--ui-border))] sm:shadow-[shadow:var(--_ods-nx-panel-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))] ${FORCED_EDGE}`,
        title: 'text-[color:var(--_ods-nx-panel-title,var(--ui-text-highlighted))]',
        close: CLOSE,
      },
    },
    modal: {
      slots: {
        content: `ods-nx-floating-surface ${PANEL} bg-[color:var(--_ods-nx-dialog-bg,var(--ui-bg))] divide-[color:var(--_ods-nx-dialog-divider,var(--ui-border))] ${FORCED_EDGE}`,
        title: 'text-[color:var(--_ods-nx-dialog-title,var(--ui-text-highlighted))]',
        footer: 'gap-[var(--_ods-nx-dialog-actions-gap,--spacing(1.5))]',
        close: CLOSE,
      },
      variants: {
        overlay: { true: { overlay: `${PANEL} bg-[color:var(--_ods-nx-dialog-overlay,color-mix(in_oklab,var(--ui-bg-elevated)_75%,transparent))]` } },
        fullscreen: {
          false: { content: 'rounded-[var(--_ods-nx-dialog-radius,calc(var(--ui-radius)*2))] ring-[color:var(--_ods-nx-dialog-stroke,var(--ui-border))] shadow-[shadow:var(--_ods-nx-dialog-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1))]' },
        },
      },
    },
    // Pill tabs are the ODS segmented control: a raised track whose chosen part went down.
    tabs: {
      slots: {
        list: TABS_PADDING,
        indicator: 'duration-[var(--_ods-nx-motion-duration,200ms)]',
        leadingIcon: FORCED_ICON,
        trigger: `${MOTION} active:not-disabled:shadow-[var(--_ods-nx-button-press,0_0_#0000)] rounded-[var(--_ods-nx-tabs-radius,calc(var(--ui-radius)*1.5))] min-h-[var(--_ods-nx-tabs-min-h,auto)] data-[state=inactive]:text-[color:var(--_ods-nx-tabs-text,var(--ui-text-muted))] hover:data-[state=inactive]:not-disabled:text-[color:var(--_ods-nx-tabs-text-hover,var(--ui-text))] hover:data-[state=inactive]:not-disabled:bg-[color:var(--_ods-nx-tabs-hover,transparent)]`,
      },
      variants: {
        color: roleVariants('root'),
        variant: {
          pill: {
            list: 'bg-[color:var(--_ods-nx-tabs-track,var(--ui-bg-elevated))] rounded-[var(--_ods-nx-tabs-track-radius,calc(var(--ui-radius)*2))] shadow-[var(--_ods-nx-tabs-well,0_0_#0000)]',
            indicator: `rounded-[var(--_ods-nx-tabs-radius,calc(var(--ui-radius)*1.5))] shadow-[shadow:var(--_ods-nx-tabs-thumb-shadow,0_1px_2px_0_rgb(0_0_0/0.05))] border-b-[length:var(--_ods-nx-tabs-mark,0px)] border-b-[color:currentColor] ${FORCED_TAB}`,
          },
          link: { indicator: FORCED_FILL, trigger: 'data-[state=active]:font-[number:var(--_ods-nx-tabs-active-weight,500)]' },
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
