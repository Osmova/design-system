import type { Meta } from '@storybook/vue3-vite'
import { componentStories, ICONS } from '../../component'

export default { title: 'Components/Media and layout/QIcon' } satisfies Meta

const c = componentStories({
  tag: 'q-icon',
  args: { name: 'star', size: '2rem', color: 'primary' },
  icons: ['name'],
  options: { size: ['1rem', '1.5rem', '2rem', '3rem'] },
  states: Object.entries(ICONS).map(([name, icon]) => [name, { name: icon, size: '2rem', color: 'primary' }]) as Array<[string, Record<string, unknown>]>,
  cell: '6rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
