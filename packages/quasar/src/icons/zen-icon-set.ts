/** Optional Zen icon set: the same glyphs as `odsIconSet` in Phosphor Light; stepper marks stay Bold on their filled dots. */

import {
  ppArrowDownLight,
  ppArrowLeftLight,
  ppArrowRightLight,
  ppArrowUpLight,
  ppArrowClockwiseLight,
  ppArrowCounterClockwiseLight,
  ppCaretDownLight,
  ppCaretLeftLight,
  ppCaretRightLight,
  ppCaretDoubleLeftLight,
  ppCaretDoubleRightLight,
  ppCheckCircleLight,
  ppCheckLight,
  ppCheckBold,
  ppPencilSimpleBold,
  ppExclamationMarkBold,
  ppCheckSquareLight,
  ppXLight,
  ppWarningLight,
  ppInfoLight,
  ppPlusLight,
  ppPaletteLight,
  ppSlidersLight,
  ppDotOutlineLight,
  ppEyedropperLight,
  ppStarLight,
  ppCaretUpLight,
  ppCloudArrowUpLight,
  ppTrashLight,
  ppListBulletsLight,
  ppListNumbersLight,
  ppTextBLight,
  ppTextItalicLight,
  ppTextUnderlineLight,
  ppTextStrikethroughLight,
  ppTextSubscriptLight,
  ppTextSuperscriptLight,
  ppTextIndentLight,
  ppTextOutdentLight,
  ppLinkLight,
  ppArrowsOutLight,
  ppQuotesLight,
  ppAlignLeftLight,
  ppAlignRightLight,
  ppAlignCenterHorizontalLight,
  ppTextAlignJustifyLight,
  ppCodeLight,
  ppTextAaLight,
  ppMinusLight,
  ppPrinterLight,
  ppCalendarBlankLight,
  ppClockLight,
} from 'quasar-extras-svg-icons/phosphor-icons-v2'

const odsZenIconSet = {
  name: 'ods-zen',

  type: {
    positive: ppCheckCircleLight,
    negative: ppWarningLight,
    info: ppInfoLight,
    warning: ppWarningLight,
  },

  arrow: {
    up: ppArrowUpLight,
    right: ppArrowRightLight,
    down: ppArrowDownLight,
    left: ppArrowLeftLight,
    dropdown: ppCaretDownLight,
  },

  chevron: {
    left: ppCaretLeftLight,
    right: ppCaretRightLight,
  },

  colorPicker: {
    spectrum: ppEyedropperLight,
    tune: ppSlidersLight,
    palette: ppPaletteLight,
  },

  pullToRefresh: {
    icon: ppArrowClockwiseLight,
  },

  carousel: {
    left: ppCaretLeftLight,
    right: ppCaretRightLight,
    up: ppCaretUpLight,
    down: ppCaretDownLight,
    navigationIcon: ppDotOutlineLight,
  },

  chip: {
    remove: ppXLight,
    selected: ppCheckLight,
  },

  datetime: {
    arrowLeft: ppCaretLeftLight,
    arrowRight: ppCaretRightLight,
    now: ppClockLight,
    today: ppCalendarBlankLight,
  },

  editor: {
    bold: ppTextBLight,
    italic: ppTextItalicLight,
    strikethrough: ppTextStrikethroughLight,
    underline: ppTextUnderlineLight,
    unorderedList: ppListBulletsLight,
    orderedList: ppListNumbersLight,
    subscript: ppTextSubscriptLight,
    superscript: ppTextSuperscriptLight,
    hyperlink: ppLinkLight,
    toggleFullscreen: ppArrowsOutLight,
    quote: ppQuotesLight,
    left: ppAlignLeftLight,
    center: ppAlignCenterHorizontalLight,
    right: ppAlignRightLight,
    justify: ppTextAlignJustifyLight,
    print: ppPrinterLight,
    outdent: ppTextOutdentLight,
    indent: ppTextIndentLight,
    removeFormat: ppXLight,
    formatting: ppTextAaLight,
    fontSize: ppTextAaLight,
    align: ppAlignLeftLight,
    hr: ppMinusLight,
    undo: ppArrowCounterClockwiseLight,
    redo: ppArrowClockwiseLight,
    heading: ppTextAaLight,
    code: ppCodeLight,
    size: ppTextAaLight,
    font: ppTextAaLight,
    viewSource: ppCodeLight,
  },

  expansionItem: {
    icon: ppCaretDownLight,
    denseIcon: ppCaretDownLight,
  },

  fab: {
    icon: ppPlusLight,
    activeIcon: ppXLight,
  },

  field: {
    clear: ppXLight,
    error: ppWarningLight,
  },

  pagination: {
    first: ppCaretDoubleLeftLight,
    prev: ppCaretLeftLight,
    next: ppCaretRightLight,
    last: ppCaretDoubleRightLight,
  },

  rating: {
    icon: ppStarLight,
  },

  stepper: {
    done: ppCheckBold,
    active: ppPencilSimpleBold,
    error: ppExclamationMarkBold,
  },

  tabs: {
    left: ppCaretLeftLight,
    right: ppCaretRightLight,
    up: ppCaretUpLight,
    down: ppCaretDownLight,
  },

  table: {
    arrowUp: ppArrowUpLight,
    warning: ppWarningLight,
    firstPage: ppCaretDoubleLeftLight,
    prevPage: ppCaretLeftLight,
    nextPage: ppCaretRightLight,
    lastPage: ppCaretDoubleRightLight,
  },

  tree: {
    icon: ppCaretRightLight,
  },

  uploader: {
    done: ppCheckLight,
    clear: ppXLight,
    add: ppPlusLight,
    upload: ppCloudArrowUpLight,
    removeQueue: ppTrashLight,
    removeUploaded: ppCheckSquareLight,
  },
} as const

export type OdsZenIconSet = typeof odsZenIconSet
export { odsZenIconSet }
export default odsZenIconSet
