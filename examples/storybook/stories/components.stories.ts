import type { Meta } from '@storybook/vue3-vite'
import ComponentsSection from '../../gallery/src/sections/ComponentsSection.vue'
import FormsSection from '../../gallery/src/sections/FormsSection.vue'
import AppsSection from '../../gallery/src/sections/AppsSection.vue'
import PluginsSection from '../../gallery/src/sections/PluginsSection.vue'
import WindowSection from '../../gallery/src/sections/WindowSection.vue'
import { section } from './section'

export default {
  title: 'Components',
  tags: ['autodocs'],
  parameters: { docs: { description: { component: 'Core Quasar components, form fields, app patterns, global plugins and the optional QWindow module.' } } },
} satisfies Meta

export const Core = section(ComponentsSection)
export const Forms = section(FormsSection)
export const Apps = section(AppsSection)
export const Plugins = section(PluginsSection)
export const Window = section(WindowSection)
