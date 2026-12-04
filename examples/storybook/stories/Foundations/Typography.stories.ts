import type { Meta } from '@storybook/vue3-vite'
import TypographySection from '../../../gallery/src/sections/TypographySection.vue'
import { section } from '../section'

export default { title: 'Foundations/Typography' } satisfies Meta

export const Gallery = section(TypographySection)
