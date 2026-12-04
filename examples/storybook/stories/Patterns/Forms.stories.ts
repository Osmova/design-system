import type { Meta } from '@storybook/vue3-vite'
import FormsSection from '../../../gallery/src/sections/FormsSection.vue'
import { section } from '../section'

export default { title: 'Patterns/Forms' } satisfies Meta

export const Gallery = section(FormsSection)
