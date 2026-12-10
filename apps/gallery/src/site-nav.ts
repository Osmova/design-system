import type { Component, InjectionKey } from 'vue'
import {
  PhAppWindow,
  PhBooks,
  PhBracketsCurly,
  PhColumns,
  PhCube,
  PhGearSix,
  PhHouse,
  PhImageSquare,
  PhPalette,
  PhPlug,
  PhPuzzlePiece,
  PhShapes,
  PhSquaresFour,
  PhSwatches,
  PhTextAa,
  PhTextbox,
  PhTextT,
} from '@phosphor-icons/vue'
import { adapters } from './adapters'
import type { GalleryTab } from './gallery-url'

export interface NavPage { name: GalleryTab, label: string, icon: Component, planned?: boolean }
export interface NavGroup { label: string, tabs: NavPage[] }

export const plannedAdapters = adapters.filter(adapter => adapter.status === 'planned')

export const quasarPages: NavPage[] = [
  { name: 'components', label: 'Components', icon: PhCube },
  { name: 'forms', label: 'Forms', icon: PhTextbox },
  { name: 'catalog', label: 'Catalog', icon: PhBooks },
  { name: 'plugins', label: 'Plugins', icon: PhPlug },
  { name: 'window', label: 'Window', icon: PhAppWindow },
  { name: 'apps', label: 'Apps', icon: PhSquaresFour },
]

export const navGroups: NavGroup[] = [
  {
    label: 'Core',
    tabs: [
      { name: 'overview', label: 'Overview', icon: PhHouse },
      { name: 'tokens', label: 'Tokens', icon: PhPalette },
      { name: 'variants', label: 'Variants', icon: PhSwatches },
      { name: 'runtime', label: 'Runtime', icon: PhGearSix },
    ],
  },
  {
    label: 'Foundations',
    tabs: [
      { name: 'typography', label: 'Typography', icon: PhTextAa },
      { name: 'icons', label: 'Icons', icon: PhShapes },
      { name: 'fonts', label: 'Fonts', icon: PhTextT },
      { name: 'scenes', label: 'Scenes', icon: PhImageSquare },
      { name: 'compare', label: 'Compare', icon: PhColumns },
    ],
  },
  {
    label: 'Adapters',
    tabs: [
      { name: 'quasar', label: 'Quasar', icon: PhPuzzlePiece },
      ...plannedAdapters.map(adapter => ({ name: adapter.tab, label: adapter.name, icon: PhBracketsCurly, planned: true })),
    ],
  },
  { label: 'Quasar components', tabs: quasarPages },
]

export interface SiteNavigation {
  href: (tab: GalleryTab) => string
  go: (tab: GalleryTab) => void
}

export const SITE_NAVIGATION: InjectionKey<SiteNavigation> = Symbol('site-navigation')
