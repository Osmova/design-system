import type { Meta } from '@storybook/vue3-vite'
import IconsSection from '../../../gallery/src/sections/IconsSection.vue'
import { section } from '../section'

export default { title: 'Foundations/Icons' } satisfies Meta

export const Gallery = section(IconsSection)
