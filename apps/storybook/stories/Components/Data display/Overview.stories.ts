import type { Meta } from '@storybook/vue3-vite'
import CatalogIdentity from '../../../../gallery/src/sections/catalog/CatalogIdentity.vue'
import { catalogOverview } from '../../catalog-overview'

export default { title: 'Components/Data display/Overview' } satisfies Meta

// Single source: the gallery section that demos this family.
export const Gallery = catalogOverview(CatalogIdentity)
