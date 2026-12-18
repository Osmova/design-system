import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect } from '@playwright/test'

// Completeness gate: every Quasar component QDS skins has a `Components/<Family>/<Name>` entry with a
// Playground and a States story. Needs a built storybook-static (the browser test config builds nothing).
const index = JSON.parse(readFileSync(new URL('../storybook-static/index.json', import.meta.url), 'utf8')) as {
  entries: Record<string, { id: string; type: string; title: string; name: string }>
}
const stories = Object.values(index.entries).filter((entry) => entry.type === 'story')

// Authoritative list: the families of .claude/reviews/0.12/anatomy-spec.md plus every top-level component the
// gallery renders (the scan below fails when the gallery starts using a component missing from both lists).
const COMPONENTS = [
  'QBtn', 'QBtnGroup', 'QBtnDropdown', 'QBtnToggle', 'QFab',
  'QInput', 'QSelect', 'QField', 'QCheckbox', 'QRadio', 'QToggle', 'QOptionGroup', 'QSlider', 'QRange', 'QKnob', 'QRating',
  'QDate', 'QTime', 'QColor', 'QFile', 'QEditor', 'QUploader', 'QPopupEdit', 'QForm',
  'QChip', 'QBadge', 'QAvatar', 'QBanner', 'QCard', 'QList', 'QItem', 'QExpansionItem', 'QTable', 'QMarkupTable', 'QTree',
  'QTimeline', 'QChatMessage', 'QSeparator',
  'QTabs', 'QTab', 'QRouteTab', 'QTabPanels', 'QBreadcrumbs', 'QPagination', 'QStepper', 'QToolbar', 'QBar',
  'QToolbarTitle', 'QLayout', 'QHeader', 'QFooter', 'QDrawer', 'QPageContainer', 'QPage', 'QPageSticky', 'QPageScroller',
  'QMenu', 'QTooltip', 'QDialog', 'QPopupProxy',
  'QLinearProgress', 'QCircularProgress', 'QSpinner', 'QSkeleton', 'QInnerLoading', 'QAjaxBar',
  'QImg', 'QVideo', 'QCarousel', 'QParallax', 'QSplitter', 'QScrollArea', 'QVirtualScroll', 'QInfiniteScroll', 'QPullToRefresh',
  'QSlideItem', 'QSpace', 'QIcon', 'QIntersection',
]
const PLUGINS = ['Notify', 'Dialog', 'BottomSheet', 'Loading', 'LoadingBar']

// Parts that are documented inside their owner's story (slots/children), not separate entries.
const PARTS: Record<string, string> = {
  QItemSection: 'QItem', QItemLabel: 'QItem', QCardSection: 'QCard', QCardActions: 'QCard', QTabPanel: 'QTabPanels',
  QStep: 'QStepper', QStepperNavigation: 'QStepper', QBreadcrumbsEl: 'QBreadcrumbs',
  QCarouselSlide: 'QCarousel', QCarouselControl: 'QCarousel', QTimelineEntry: 'QTimeline', QFabAction: 'QFab',
  QTr: 'QTable', QTh: 'QTable', QTd: 'QTable', QUploaderAddTrigger: 'QUploader',
  QSpinnerDots: 'QSpinner',
}

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : path.endsWith('.vue') ? [path] : []
  })
}
const pascal = (tag: string) => tag.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join('')

function storyFor(name: string, kind: 'Playground' | 'States', family?: string) {
  return stories.find((entry) => entry.name === kind
    && (family ? entry.title === `Components/${family}/${name}` : /^Components\/[^/]+\/[^/]+$/.test(entry.title) && entry.title.endsWith(`/${name}`)))
}

for (const name of COMPONENTS) {
  test(`${name} has Playground and States stories`, () => {
    expect(storyFor(name, 'Playground'), `Components/<Family>/${name} Playground`).toBeTruthy()
    expect(storyFor(name, 'States'), `Components/<Family>/${name} States`).toBeTruthy()
  })
}

for (const name of PLUGINS) {
  test(`plugin ${name} has Playground and States stories`, () => {
    expect(storyFor(name, 'Playground', 'Plugins'), `Components/Plugins/${name} Playground`).toBeTruthy()
    expect(storyFor(name, 'States', 'Plugins'), `Components/Plugins/${name} States`).toBeTruthy()
  })
}

test('every component and plugin entry has a Docs page', () => {
  const docs = new Set(Object.values(index.entries).filter((entry) => entry.type === 'docs').map((entry) => entry.title))
  const titles = new Set(stories.filter((entry) => /^Components\/[^/]+\/(?!Overview$)[^/]+$/.test(entry.title)).map((entry) => entry.title))
  expect([...titles].filter((title) => !docs.has(title))).toEqual([])
  for (const title of ['Introduction', 'Guides/Getting started', 'Guides/Theming', 'Guides/Accessibility', 'Guides/Design review']) expect(docs.has(title), title).toBe(true)
})

test('every Quasar component the gallery renders is covered or a documented part', () => {
  const used = new Set<string>()
  for (const file of files(new URL('../../gallery/src', import.meta.url).pathname)) {
    for (const match of readFileSync(file, 'utf8').matchAll(/<(q-[a-z0-9-]+|Q[A-Z][A-Za-z0-9]*)[\s/>]/g)) {
      used.add(match[1].startsWith('q-') ? pascal(match[1]) : match[1])
    }
  }
  const unknown = [...used].filter((name) => !COMPONENTS.includes(name) && !(name in PARTS) && !/^QSpinner[A-Z]/.test(name))
  expect(unknown, 'add a Components/<Family>/<Name> story and list it in COMPONENTS, or document it in PARTS').toEqual([])
  for (const owner of Object.values(PARTS)) expect(COMPONENTS, owner).toContain(owner)
})

test('the tree has no separate proof group and the gallery sections are reachable', () => {
  const groups = new Set(stories.map((entry) => entry.title.split('/')[0]))
  expect([...groups].sort()).toEqual(['Components', 'Conformance', 'Foundations', 'Patterns'])
  for (const title of ['Components/Overlays/Overview', 'Components/Feedback/Spinners', 'Patterns/Compare', 'Patterns/Apps', 'Patterns/Forms', 'Patterns/Window', 'Patterns/Scenes', 'Conformance/Native', 'Conformance/Catalog proof']) {
    expect(stories.some((entry) => entry.title === title), title).toBe(true)
  }
})
