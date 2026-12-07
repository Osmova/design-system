import type { Meta } from '@storybook/vue3-vite'
import CatalogActions from '../../../../gallery/src/sections/catalog/CatalogActions.vue'
import { catalogOverview } from '../../catalog-overview'

export default { title: 'Components/Actions/Overview' } satisfies Meta

// Single source: the gallery section that demos this family.
export const Gallery = catalogOverview(CatalogActions)
