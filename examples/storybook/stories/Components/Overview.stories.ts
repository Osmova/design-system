import type { Meta } from '@storybook/vue3-vite'
import ComponentsSection from '../../../gallery/src/sections/ComponentsSection.vue'
import { section } from '../section'

export default { title: 'Components/Overview' } satisfies Meta

export const Gallery = section(ComponentsSection)
