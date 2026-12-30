// Class strings every Nuxt UI skin uses for the properties skins share. Two skins that set one
// property must spell it identically, or twMerge erases the earlier skin's class when they merge.
// Owned by the default lane: other skin lanes request additions here and never edit it.
// Class strings stay literal: Tailwind scans the built file.

// Focus outline: Nuxt UI's 3px outline at a quarter of the colour becomes the ODS focus stroke and width
// (the bridge, nuxt-ui/theme.css, draws the same on every variant; these keep a skin right without it).
export const FOCUS = 'outline-[color:var(--_ods-nx-focus-paint,color-mix(in_oklab,var(--_ods-nx-role-line)_25%,transparent))] focus-visible:outline-[length:var(--_ods-nx-focus-width,3px)]'
export const FOCUS_EDGE = 'focus-visible:ring-[color:var(--_ods-nx-focus-edge,var(--_ods-nx-role-line))]'

// Outlined field frame shared by Input, Textarea and the Select trigger.
export const FIELD_FRAME = 'bg-[color:var(--_ods-nx-field-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-field-stroke,var(--ui-border-accented))] shadow-[var(--_ods-nx-field-shadow,0_0_#0000)] disabled:bg-[color:var(--_ods-nx-field-bg-disabled,var(--ui-bg))]'
// Read-only text fields swap the ring for a dashed edge (a disabled field is read-only too: excluded).
export const FIELD_READONLY = 'read-only:not-disabled:ring-[length:var(--_ods-nx-field-readonly-ring,1px)] read-only:not-disabled:border-[length:var(--_ods-nx-field-readonly-border,0px)] read-only:not-disabled:[border-style:var(--_ods-nx-field-readonly-style,solid)] read-only:not-disabled:border-[color:var(--_ods-nx-field-readonly-stroke,currentColor)]'
export const FIELD_INVALID = 'ring-[color:var(--_ods-nx-field-invalid-stroke,var(--ui-error))] shadow-[var(--_ods-nx-field-invalid-halo,0_0_#0000)]'

// The frame of the fields that open a list or count: SelectMenu, InputMenu and InputNumber.
export const COMBO = 'bg-[color:var(--_ods-nx-combo-bg,var(--ui-bg))] ring-[color:var(--_ods-nx-combo-stroke,var(--ui-border-accented))] shadow-[var(--_ods-nx-combo-shadow,0_0_#0000)] rounded-[var(--_ods-nx-combo-radius,calc(var(--ui-radius)*1.5))]'
export const COMBO_TRIGGER = 'hover:bg-[color:var(--_ods-nx-combo-hover,var(--ui-bg-elevated))] disabled:bg-[color:var(--_ods-nx-combo-bg,var(--ui-bg))]'
// The edge of a choice card that is not chosen.
export const CHOICE_EDGE = 'border-[color:var(--_ods-nx-choice-stroke,var(--ui-border))] hover:not-has-disabled:not-has-aria-disabled:not-has-focus-visible:not-has-data-[state=checked]:border-[color:var(--_ods-nx-choice-stroke,var(--ui-border-accented))]'

// Disabled dimming: on the part itself, or on a Reka item marked data-disabled.
export const DISABLED = 'opacity-[var(--_ods-nx-disabled-opacity,0.75)]'
export const DISABLED_ITEM = 'data-disabled:opacity-[var(--_ods-nx-disabled-opacity,0.75)]'
// The row of a list or menu that is highlighted, open or chosen.
export const ITEM_STATES = 'data-highlighted:not-data-disabled:before:bg-[color:var(--_ods-nx-popup-item-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))] data-[state=open]:before:bg-[color:var(--_ods-nx-popup-item-hover,color-mix(in_oklab,var(--ui-bg-elevated)_50%,transparent))] aria-selected:before:bg-[color:var(--_ods-nx-popup-item-selected,transparent)] data-[state=checked]:before:bg-[color:var(--_ods-nx-popup-item-selected,transparent)]'

// A text area of one row is as high as the button of its size: the .css sets the padding there.
export const AREA_SIZES = {
  sm: { base: 'px-[var(--_ods-nx-field-px,--spacing(2.5))] py-[var(--_ods-nx-area-py-sm,--spacing(1.5))]', leading: 'inset-y-[var(--_ods-nx-area-py-sm,--spacing(1.5))]', trailing: 'inset-y-[var(--_ods-nx-area-py-sm,--spacing(1.5))]' },
  md: { base: 'px-[var(--_ods-nx-field-px,--spacing(2.5))] py-[var(--_ods-nx-area-py-md,--spacing(1.5))]', leading: 'inset-y-[var(--_ods-nx-area-py-md,--spacing(1.5))]', trailing: 'inset-y-[var(--_ods-nx-area-py-md,--spacing(1.5))]' },
  lg: { base: 'px-[var(--_ods-nx-field-px,--spacing(3))] py-[var(--_ods-nx-area-py-lg,--spacing(2))]', leading: 'inset-y-[var(--_ods-nx-area-py-lg,--spacing(2))]', trailing: 'inset-y-[var(--_ods-nx-area-py-lg,--spacing(2))]' },
  xl: { base: 'py-[var(--_ods-nx-area-py-xl,--spacing(2))]', leading: 'inset-y-[var(--_ods-nx-area-py-xl,--spacing(2))]', trailing: 'inset-y-[var(--_ods-nx-area-py-xl,--spacing(2))]' },
}

// The close button takes the height of the controls: it stays level with the title, and a one-line note keeps its height.
export const CLOSE = 'top-[var(--_ods-nx-dialog-close-top,--spacing(4))]'
export const NOTE_CLOSE = 'my-[var(--_ods-nx-note-close-my,0px)]'

export const FLOAT = '[&[data-state]]:[animation-duration:var(--_ods-nx-motion-duration,100ms)]'
export const PANEL = '[&[data-state]]:[animation-duration:var(--_ods-nx-motion-duration,200ms)]'

// A field that holds several tags grows from the height of the others.
export const TAG_SIZES = {
  sm: { base: 'min-h-[var(--_ods-nx-combo-h-sm,auto)]' },
  md: { base: 'min-h-[var(--_ods-nx-combo-h-md,auto)]' },
  lg: { base: 'min-h-[var(--_ods-nx-combo-h-lg,auto)]' },
  xl: { base: 'min-h-[var(--_ods-nx-combo-h-xl,auto)]' },
}
// The empty input after the tags stays on their line: its own default width would send it alone to the next one.
export const TAG_INPUT = 'min-w-[var(--_ods-nx-tag-input-min,auto)] basis-[var(--_ods-nx-tag-input-basis,0%)] [field-sizing:var(--_ods-nx-tag-input-sizing,fixed)]'

// Checkbox and radio box: control stroke, the role stroke once checked (focus keeps its ring).
export const CHECK_BASE = 'ring-[color:var(--_ods-nx-check-stroke,var(--ui-border-accented))] not-focus-visible:data-[state=checked]:ring-[color:var(--_ods-nx-check-stroke-on,var(--ui-border-accented))]'
export const CHECK_LABEL = 'font-[number:var(--_ods-nx-check-label-weight,500)] text-[color:var(--_ods-nx-check-label-text,var(--ui-text))]'

// Forced colours drop fills and shadows, rings included, and paint Nuxt Icon's masked glyphs in the page
// colour: a real border, and a system colour for the glyph (an inline SVG follows the text colour already).
export const FORCED_EDGE = 'forced-colors:border'
export const FORCED_ICON = 'forced-colors:[&.iconify]:bg-[CanvasText]'

// System colours survive forced colours: a state drawn as a fill, its mark or thumb, and a selected edge.
export const FORCED_FILL = 'forced-colors:bg-[Highlight]!'
export const FORCED_MARK = 'forced-colors:text-[color:HighlightText] forced-colors:[&.iconify]:bg-[HighlightText]'
export const FORCED_DOT = 'forced-colors:after:bg-[HighlightText]'
export const FORCED_SWITCH = 'forced-colors:data-[state=checked]:bg-[Highlight]'
export const FORCED_THUMB = 'forced-colors:bg-[ButtonText] forced-colors:data-[state=checked]:bg-[HighlightText]'
export const FORCED_TAB = 'forced-colors:border-b-2'
// Thicker than the list border it sits on.
export const FORCED_LINK_TAB_Y = 'forced-colors:h-[3px]'
export const FORCED_LINK_TAB_X = 'forced-colors:w-[3px]'

// Pill tabs: the thumb is inset by the list padding.
export const TABS_PADDING = 'p-[var(--_ods-nx-tabs-padding,--spacing(1))]'
export const TABS_INSET_Y = 'inset-y-[var(--_ods-nx-tabs-padding,--spacing(1))]'
export const TABS_INSET_X = 'inset-x-[var(--_ods-nx-tabs-padding,--spacing(1))]'

// A track keeps its full thickness: an outline takes no room.
export const FORCED_TRACK = 'forced-colors:outline'
// The chosen card, the current page and the active menu item draw a bar that takes no room.
export const FORCED_CHECKED = 'forced-colors:relative forced-colors:has-data-[state=checked]:after:absolute forced-colors:has-data-[state=checked]:after:inset-x-1/4 forced-colors:has-data-[state=checked]:after:bottom-0.5 forced-colors:has-data-[state=checked]:after:h-[3px] forced-colors:has-data-[state=checked]:after:bg-[Highlight]'
export const FORCED_CURRENT = 'forced-colors:relative forced-colors:aria-[current=page]:after:absolute forced-colors:aria-[current=page]:after:inset-x-1/4 forced-colors:aria-[current=page]:after:bottom-0.5 forced-colors:aria-[current=page]:after:h-[3px] forced-colors:aria-[current=page]:after:bg-[Highlight]'
export const FORCED_ACTIVE = 'forced-colors:after:absolute forced-colors:after:inset-y-1.5 forced-colors:after:start-0.5 forced-colors:after:w-[3px] forced-colors:after:bg-[Highlight]'

// Icon-only buttons take the control height as their width, except inside a field (each skin's css).
export const SQUARE = 'aspect-[var(--_ods-nx-button-square,auto)] justify-center'

// An open or chosen button: a line inside the edge, and the fill of a button that has none at rest.
export const MARK = 'forced-colors:[&:is([aria-selected=true],[aria-pressed=true],[aria-expanded=true],[aria-current=page],[data-state=on],[data-state=checked],[data-state=open],[data-selected=true])]:border-b-[3px] inset-ring-[length:var(--_ods-nx-button-mark,0px)] inset-ring-[color:var(--_ods-nx-button-mark-color,currentColor)]'
export const PLAIN = 'bg-[color:var(--_ods-nx-button-plain-fill,transparent)] disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)] aria-disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)]'
// Nuxt UI clears a disabled one in the dark, and under the pointer.
export const PLAIN_DARK = 'dark:disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)] dark:aria-disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)]'
export const PLAIN_HOVER = 'hover:disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)] hover:aria-disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)] dark:hover:disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)] dark:hover:aria-disabled:bg-[color:var(--_ods-nx-button-plain-fill,transparent)]'
