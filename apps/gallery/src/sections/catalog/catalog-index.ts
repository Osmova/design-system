import inventory from '../../../../../packages/quasar/catalog/native-inventory.json'
import { catalogLinks } from '../../catalog-links'

export const CATALOG_FAMILIES = ['Actions', 'Forms', 'Data display', 'Navigation', 'Overlays', 'Feedback', 'Media and layout', 'Plugins'] as const
export type CatalogFamily = typeof CATALOG_FAMILIES[number]

export interface CatalogEntry {
  name: string
  family: CatalogFamily
  purpose: string
  plugin: boolean
  storybook: string
}

const meta: Record<string, [CatalogFamily, string]> = {
  QBtn: ['Actions', 'Primary, secondary and icon buttons.'],
  QBtnDropdown: ['Actions', 'Button that opens a menu of related actions.'],
  QBtnGroup: ['Actions', 'Joins buttons into one segmented control.'],
  QBtnToggle: ['Actions', 'Single choice from a row of toggle buttons.'],
  QFab: ['Actions', 'Floating action button with expandable actions.'],
  QCheckbox: ['Forms', 'Boolean or multi-value choice.'],
  QColor: ['Forms', 'Palette, spectrum and tune colour picker.'],
  QDate: ['Forms', 'Calendar date and range picker.'],
  QEditor: ['Forms', 'Rich-text WYSIWYG editor.'],
  QField: ['Forms', 'Field wrapper for custom controls.'],
  QFile: ['Forms', 'File picker field with chips and progress.'],
  QForm: ['Forms', 'Form container with validation and reset.'],
  QInput: ['Forms', 'Text input with label, hint and validation.'],
  QKnob: ['Forms', 'Circular value control.'],
  QOptionGroup: ['Forms', 'Group of radios, checkboxes or toggles.'],
  QPopupEdit: ['Forms', 'Inline popup editing of a value.'],
  QRadio: ['Forms', 'Single choice within a group.'],
  QRange: ['Forms', 'Two-handle range slider.'],
  QRating: ['Forms', 'Star-style rating input.'],
  QSelect: ['Forms', 'Single or multiple selection from options.'],
  QSlider: ['Forms', 'Single value slider.'],
  QTime: ['Forms', 'Clock time picker.'],
  QToggle: ['Forms', 'On/off switch.'],
  QUploader: ['Forms', 'File queue with upload controls.'],
  QAvatar: ['Data display', 'Initials, icon or image identity.'],
  QBadge: ['Data display', 'Short status or count label.'],
  QBanner: ['Data display', 'Inline message with optional actions.'],
  QCard: ['Data display', 'Surface grouping related content.'],
  QChatMessage: ['Data display', 'Sent and received chat bubbles.'],
  QChip: ['Data display', 'Compact tag, filter or selection token.'],
  QExpansionItem: ['Data display', 'Collapsible list item.'],
  QList: ['Data display', 'Vertical list of items and sections.'],
  QMarkupTable: ['Data display', 'Styled native HTML table.'],
  QSeparator: ['Data display', 'Horizontal or vertical divider.'],
  QTable: ['Data display', 'Data table with sorting and pagination.'],
  QTimeline: ['Data display', 'Chronological sequence of entries.'],
  QTree: ['Data display', 'Hierarchical, selectable node tree.'],
  QBar: ['Navigation', 'Compact system bar.'],
  QBreadcrumbs: ['Navigation', 'Path to the current page.'],
  QDrawer: ['Navigation', 'Side panel of a layout.'],
  QFooter: ['Navigation', 'Bottom bar of a layout.'],
  QHeader: ['Navigation', 'Top bar of a layout.'],
  QLayout: ['Navigation', 'App shell for header, drawers, page and footer.'],
  QPage: ['Navigation', 'Main content area of a layout.'],
  QPageContainer: ['Navigation', 'Positions pages between layout bars.'],
  QPageScroller: ['Navigation', 'Back-to-top affordance after scrolling.'],
  QPageSticky: ['Navigation', 'Element pinned to a page corner.'],
  QPagination: ['Navigation', 'Page number navigation.'],
  QStepper: ['Navigation', 'Multi-step flow with progress.'],
  QTabPanels: ['Navigation', 'Panels switched by tabs.'],
  QTabs: ['Navigation', 'Tab strip for sibling views.'],
  QToolbar: ['Navigation', 'Row of title and actions.'],
  QToolbarTitle: ['Navigation', 'Truncating toolbar title.'],
  QDialog: ['Overlays', 'Modal surface for focused tasks.'],
  QMenu: ['Overlays', 'Anchored popup menu.'],
  QPopupProxy: ['Overlays', 'Menu on desktop, dialog on mobile.'],
  QTooltip: ['Overlays', 'Hover or focus hint.'],
  QAjaxBar: ['Feedback', 'Page-edge loading bar.'],
  QCircularProgress: ['Feedback', 'Circular determinate progress.'],
  QInnerLoading: ['Feedback', 'Loading overlay inside a container.'],
  QLinearProgress: ['Feedback', 'Linear determinate progress.'],
  QSkeleton: ['Feedback', 'Placeholder while content loads.'],
  QCarousel: ['Media and layout', 'Slides with navigation controls.'],
  QIcon: ['Media and layout', 'Icon glyph from the icon set.'],
  QImg: ['Media and layout', 'Responsive image with loading states.'],
  QInfiniteScroll: ['Media and layout', 'Loads more content on scroll.'],
  QParallax: ['Media and layout', 'Scrolling parallax media.'],
  QPullToRefresh: ['Media and layout', 'Pull gesture to refresh content.'],
  QScrollArea: ['Media and layout', 'Scroll container with custom thumbs.'],
  QSlideItem: ['Media and layout', 'Swipe item revealing actions.'],
  QSplitter: ['Media and layout', 'Resizable two-pane split.'],
  QVideo: ['Media and layout', 'Embedded responsive video.'],
  QVirtualScroll: ['Media and layout', 'Renders only the visible rows.'],
  Dialog: ['Plugins', 'Programmatic alert, confirm and prompt.'],
  Notify: ['Plugins', 'Transient notification toasts.'],
  BottomSheet: ['Plugins', 'Action sheet from the bottom edge.'],
  Loading: ['Plugins', 'Full-screen blocking loader.'],
  LoadingBar: ['Plugins', 'Page-edge progress bar.'],
}

export const storyId = (family: string, name: string) =>
  `components-${family}-${name}--playground`.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-')

const storybookBase = catalogLinks.find(link => link.name === 'storybook')?.href ?? 'storybook/'

function entry(name: string, plugin: boolean, stories: string[] = []): CatalogEntry {
  const [fallback, purpose] = meta[name] ?? [plugin ? 'Plugins' : 'Media and layout', 'Quasar component.']
  const titled = stories.find(title => title.startsWith('Components/') && title.endsWith(`/${name}`))?.split('/')[1]
  const family = CATALOG_FAMILIES.find(item => item === titled) ?? fallback
  return { name, family, purpose, plugin, storybook: `${storybookBase}?path=/story/${storyId(family, name)}` }
}

type InventoryRow = { name: string, disposition?: string, stories?: string[] }

export const catalogEntries: CatalogEntry[] = [
  ...(inventory.exports as InventoryRow[]).filter(item => item.disposition === 'core').map(item => entry(item.name, false, item.stories)),
  ...(inventory.visualPlugins as InventoryRow[]).map(item => entry(item.name, true, item.stories)),
].sort((a, b) => a.name.localeCompare(b.name))
