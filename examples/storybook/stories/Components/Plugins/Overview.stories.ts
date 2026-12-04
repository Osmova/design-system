import type { Meta } from '@storybook/vue3-vite'
import PluginsSection from '../../../../gallery/src/sections/PluginsSection.vue'
import { section } from '../../section'

export default { title: 'Components/Plugins/Overview' } satisfies Meta

// Single source: the gallery section that demos the plugins.
export const Gallery = section(PluginsSection)
