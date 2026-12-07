// Import alias only: upstream component files stay byte-exact. Lucide glyphs come
// from lucide-static at the same version the ODS Lucide icon set is generated from.
import { defineComponent, h } from 'vue'
import { Check as check, ChevronDown as chevronDown, ChevronRight as chevronRight, ChevronUp as chevronUp, Circle as circle, Folder as folder, House as house, PanelLeft as panelLeft, Plus as plus, Settings as settings, X as x } from 'lucide-static'

function lucide(svg: string, name: string) {
  const inner = svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'))
  return defineComponent({
    name,
    inheritAttrs: false,
    setup: (_, { attrs }) => () => h('svg', {
      xmlns: 'http://www.w3.org/2000/svg', width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...attrs, class: ['lucide', attrs.class], innerHTML: inner,
    }),
  })
}

export const Check = lucide(check, 'Check')
export const ChevronDown = lucide(chevronDown, 'ChevronDown')
export const ChevronUp = lucide(chevronUp, 'ChevronUp')
export const ChevronRight = lucide(chevronRight, 'ChevronRight')
export const Circle = lucide(circle, 'Circle')
export const CircleIcon = Circle
export const PanelLeft = lucide(panelLeft, 'PanelLeft')
export const X = lucide(x, 'X')
export const Plus = lucide(plus, 'Plus')
export const House = lucide(house, 'House')
export const Folder = lucide(folder, 'Folder')
export const Settings = lucide(settings, 'Settings')
