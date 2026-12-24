// State comes from ARIA and data attributes that Radix, Base UI and Reka UI all set.
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ods-stroke-focus'
const MOTION = 'transition duration-150 motion-reduce:transition-none'
const CONTROL = `${FOCUS} ${MOTION} disabled:cursor-not-allowed disabled:opacity-50`

const BUTTON = `${CONTROL} inline-flex h-ods-control-md items-center justify-center gap-2 rounded-ods-control border px-4 font-medium`
export const BUTTON_PRIMARY = `${BUTTON} border-transparent bg-ods-primary text-ods-text-on-primary enabled:hover:bg-ods-primary-hover`
export const BUTTON_OUTLINE = `${BUTTON} border-ods-stroke-strong text-ods-text enabled:hover:bg-ods-surface-2`

export const FIELD = 'flex flex-col gap-1'
export const LABEL = 'font-medium text-ods-text'
export const INPUT = `${CONTROL} h-ods-control-md w-full rounded-ods-field border border-ods-stroke-strong bg-ods-surface-0 px-3 text-ods-text placeholder:text-ods-text-muted aria-invalid:border-ods-stroke-error`
export const ERROR = 'text-ods-caption text-ods-fg-negative'
export const SELECT = `${CONTROL} flex h-ods-control-md w-full items-center justify-between gap-2 rounded-ods-field border border-ods-stroke-strong bg-ods-surface-0 px-3 text-ods-text`

export const CHOICE = 'flex items-center gap-2'
const TOGGLE = `${FOCUS} ${MOTION} inline-flex shrink-0 items-center border border-ods-stroke-strong bg-ods-surface-0 aria-checked:bg-ods-primary data-disabled:cursor-not-allowed data-disabled:opacity-50`
export const CHECKBOX = `${TOGGLE} size-5 justify-center rounded-ods-check text-ods-text-on-primary`
export const SWITCH = `${TOGGLE} group h-6 w-10 rounded-ods-full px-[3px]`
export const SWITCH_THUMB = `${MOTION} block size-4 rounded-ods-full bg-ods-stroke-strong ltr:group-aria-checked:translate-x-4 rtl:group-aria-checked:-translate-x-4 group-aria-checked:bg-ods-text-on-primary forced-colors:bg-[ButtonText]!`

export const TAB_LIST = 'flex border-b border-ods-border'
export const TAB = `${FOCUS} ${MOTION} -mb-px border-b-2 border-transparent px-3 py-2 text-ods-text-muted aria-selected:border-ods-fg-primary aria-selected:text-ods-text-strong forced-colors:border-[Canvas] forced-colors:aria-selected:border-[Highlight] data-disabled:cursor-not-allowed data-disabled:opacity-50`
export const TAB_PANEL = `${FOCUS} py-3`

const POPUP = `${FOCUS} ${MOTION} border border-ods-border bg-ods-bg-flyout text-ods-text shadow-ods-16 starting:opacity-0`
export const LIST_POPUP = `${POPUP} max-h-64 min-w-40 overflow-y-auto rounded-ods-field p-1`
export const LIST_ITEM = 'flex cursor-default items-center justify-between gap-2 rounded-ods-item px-2 py-1.5 data-highlighted:bg-ods-surface-2 data-highlighted:outline-2 data-highlighted:-outline-offset-2 data-highlighted:outline-ods-stroke-focus data-disabled:opacity-50'
export const POPOVER = `${POPUP} max-w-64 rounded-ods-field p-3`

export const SCRIM = `${MOTION} fixed inset-0 bg-ods-bg-overlay starting:opacity-0`
export const DIALOG = `${POPUP} fixed inset-0 m-auto flex h-fit max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-md flex-col gap-3 overflow-y-auto rounded-ods-box p-6`
export const DIALOG_TITLE = 'text-ods-title font-semibold text-ods-text-strong'
export const DIALOG_TEXT = 'text-ods-text-muted'
export const DIALOG_ACTIONS = 'flex flex-wrap justify-end gap-2'
