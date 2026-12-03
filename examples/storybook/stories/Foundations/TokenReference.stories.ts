import type { Meta } from '@storybook/vue3-vite'
import TokensSection from '../../../gallery/src/sections/TokensSection.vue'
import { section } from '../section'

export default { title: 'Foundations/Token reference (gallery)' } satisfies Meta

export const Gallery = section(TokensSection)
