import type { Meta } from '@storybook/vue3-vite'
import { componentStories } from '../../component'

export default { title: 'Components/Data display/QAvatar' } satisfies Meta

const c = componentStories({
  tag: 'q-avatar',
  args: { text: 'AB', size: '2.5rem', color: 'primary', textColor: 'white', square: false, rounded: false, fontSize: '' },
  body: (A) => '{{ ' + A + '.text }}',
  omit: ['text'],
  base: { text: 'AB', color: 'primary', textColor: 'white' },
  states: [['circle', {}], ['rounded', { rounded: true }], ['square', { square: true }], ['small', { size: '1.5rem' }], ['large', { size: '4rem' }], ['negative', { color: 'negative' }]],
  cell: '8rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
