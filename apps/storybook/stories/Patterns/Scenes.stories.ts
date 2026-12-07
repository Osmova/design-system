import type { Meta } from '@storybook/vue3-vite'
import ScenesSection from '../../../gallery/src/sections/ScenesSection.vue'
import { section } from '../section'

export default { title: 'Patterns/Scenes' } satisfies Meta

export const Gallery = section(ScenesSection)
