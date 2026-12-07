import type { Meta } from '@storybook/vue3-vite'
import AppsSection from '../../../gallery/src/sections/AppsSection.vue'
import { section } from '../section'

export default { title: 'Patterns/Apps' } satisfies Meta

export const Gallery = section(AppsSection)
