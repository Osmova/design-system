import type { Meta } from '@storybook/vue3-vite'
import TokensSection from '../../gallery/src/sections/TokensSection.vue'
import TypographySection from '../../gallery/src/sections/TypographySection.vue'
import IconsSection from '../../gallery/src/sections/IconsSection.vue'
import FontsSection from '../../gallery/src/sections/FontsSection.vue'
import VariantsSection from '../../gallery/src/sections/VariantsSection.vue'
import ScenesSection from '../../gallery/src/sections/ScenesSection.vue'
import { section } from './section'

export default {
  title: 'Foundations',
  tags: ['autodocs'],
  parameters: { docs: { description: { component: 'Tokens, type, icons, fonts and the variant set. Switch mode, variant, shadcn palette and ink colour from the toolbar.' } } },
} satisfies Meta

export const Tokens = section(TokensSection)
export const Typography = section(TypographySection)
export const Icons = section(IconsSection)
export const Fonts = section(FontsSection)
export const Variants = section(VariantsSection)
export const Scenes = section(ScenesSection)
