import type { Meta } from '@storybook/vue3-vite'
import WindowSection from '../../../gallery/src/sections/WindowSection.vue'
import { section } from '../section'

export default { title: 'Patterns/Window' } satisfies Meta

export const Gallery = section(WindowSection)
