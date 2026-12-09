import type { Meta } from '@storybook/vue3-vite'
import VariantsSection from '../../../gallery/src/sections/VariantsSection.vue'
import { section } from '../section'

export default { title: 'Foundations/Variants overview' } satisfies Meta

export const Gallery = section(VariantsSection)
