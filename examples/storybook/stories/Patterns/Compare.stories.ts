import type { Meta } from '@storybook/vue3-vite'
import CompareSection from '../../../gallery/src/sections/CompareSection.vue'
import { section } from '../section'

export default { title: 'Patterns/Compare' } satisfies Meta

export const Gallery = section(CompareSection)
