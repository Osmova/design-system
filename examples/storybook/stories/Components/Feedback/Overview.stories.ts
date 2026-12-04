import type { Meta } from '@storybook/vue3-vite'
import CatalogLoadingData from '../../../../gallery/src/sections/catalog/CatalogLoadingData.vue'
import { catalogOverview } from '../../catalog-overview'

export default { title: 'Components/Feedback/Overview' } satisfies Meta

// Single source: the gallery section that demos this family.
export const Gallery = catalogOverview(CatalogLoadingData)
