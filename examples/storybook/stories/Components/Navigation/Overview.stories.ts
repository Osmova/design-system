import type { Meta } from '@storybook/vue3-vite'
import CatalogIntro from '../../../../gallery/src/sections/catalog/CatalogIntro.vue'
import { catalogOverview } from '../../catalog-overview'

export default { title: 'Components/Navigation/Overview' } satisfies Meta

// Single source: the gallery section that demos this family.
export const Gallery = catalogOverview(CatalogIntro)
