import type { Meta } from '@storybook/vue3-vite'
import CatalogForms from '../../../../gallery/src/sections/catalog/CatalogForms.vue'
import { catalogOverview } from '../../catalog-overview'

export default { title: 'Components/Forms/Overview' } satisfies Meta

// Single source: the gallery section that demos this family.
export const Gallery = catalogOverview(CatalogForms)
