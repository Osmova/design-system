import type { Meta } from '@storybook/vue3-vite'
import FontsSection from '../../../gallery/src/sections/FontsSection.vue'
import { section } from '../section'

export default { title: 'Foundations/Fonts' } satisfies Meta

export const Gallery = section(FontsSection)
