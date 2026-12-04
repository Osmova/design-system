import type { Meta } from '@storybook/vue3-vite'
import CatalogComplexMedia from '../../../../gallery/src/sections/catalog/CatalogComplexMedia.vue'
import { catalogOverview } from '../../catalog-overview'

export default { title: 'Components/Media and layout/Overview' } satisfies Meta

// Single source: the gallery section that demos this family.
export const Gallery = catalogOverview(CatalogComplexMedia)
