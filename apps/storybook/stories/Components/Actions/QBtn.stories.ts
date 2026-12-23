import type { Meta } from '@storybook/vue3-vite'
import { componentStories, COLORS, SIZES, docs } from '../../component'

export default { title: 'Components/Actions/QBtn', tags: ['autodocs'], parameters: docs('The button: neutral by default, a solid role fill with color, and .ods-tonal for a soft wash.', 'vue-components/button') } satisfies Meta

const c = componentStories({
  tag: 'q-btn',
  args: { label: 'Button', icon: 'none', noCaps: true, flat: false, outline: false, unelevated: false, push: false, rounded: false, square: false, round: false, dense: false, disable: false, loading: false, glossy: false },
  options: { color: COLORS, size: SIZES },
  icons: ['icon', 'iconRight'],
  states: [
    ['standard', { label: 'Standard', color: 'primary', noCaps: true }],
    ['unelevated', { label: 'Unelevated', color: 'primary', unelevated: true, noCaps: true }],
    ['tonal', { label: 'Tonal', color: 'primary', unelevated: true, noCaps: true, class: 'ods-tonal' }],
    ['outline', { label: 'Outline', color: 'primary', outline: true, noCaps: true }],
    ['flat', { label: 'Flat', color: 'primary', flat: true, noCaps: true }],
    ['push', { label: 'Push', color: 'primary', push: true, noCaps: true }],
    ['rounded', { label: 'Rounded', color: 'primary', rounded: true, noCaps: true }],
    ['negative', { label: 'Negative', color: 'negative', noCaps: true }],
    ['dense', { label: 'Dense', color: 'primary', dense: true, noCaps: true }],
    ['disabled', { label: 'Disabled', color: 'primary', disable: true, noCaps: true }],
    ['loading', { label: 'Loading', color: 'primary', loading: true, noCaps: true }],
    ['sizes xs', { label: 'XS', color: 'primary', size: 'xs', noCaps: true }],
    ['sizes xl', { label: 'XL', color: 'primary', size: 'xl', noCaps: true }],
  ],
  cell: '10rem',
})

export const Playground = c.Playground
export const States = c.States
