import type { Meta } from '@storybook/vue3-vite'
import * as quasar from 'quasar'
import CatalogSection from '../../gallery/src/sections/CatalogSection.vue'
import CatalogIntro from '../../gallery/src/sections/catalog/CatalogIntro.vue'
import CatalogActions from '../../gallery/src/sections/catalog/CatalogActions.vue'
import CatalogIdentity from '../../gallery/src/sections/catalog/CatalogIdentity.vue'
import CatalogForms from '../../gallery/src/sections/catalog/CatalogForms.vue'
import CatalogLoadingData from '../../gallery/src/sections/catalog/CatalogLoadingData.vue'
import CatalogComplexMedia from '../../gallery/src/sections/catalog/CatalogComplexMedia.vue'
import { section } from './section'

// Importing the section once brings its shared catalog layout styles.
void CatalogSection

export default {
  title: 'Catalog',
  tags: ['autodocs'],
  parameters: { docs: { description: { component: 'Every remaining skinned Quasar family, grouped as in the gallery catalog.' } } },
} satisfies Meta

export const NavigationAndBanners = section(CatalogIntro)
export const Actions = section(CatalogActions)
export const ActionsFocus = section(CatalogActions, {
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLElement>('.q-btn:not([disabled])')?.focus()
  },
})
export const IdentityAndPanels = section(CatalogIdentity)
export const FormsAndPickers = section(CatalogForms)
export const LoadingAndData = section(CatalogLoadingData)
export const ComplexAndMedia = section(CatalogComplexMedia)

const spinners = Object.keys(quasar).filter((name) => name.startsWith('QSpinner')).sort()

export const Spinners = {
  render: () => ({
    setup: () => ({ spinners }),
    template: `
      <q-card class="catalog-card q-pa-lg">
        <div class="catalog-grid catalog-grid--three">
          <div v-for="name in spinners" :key="name" class="catalog-demo row items-center q-gutter-md" :data-spinner="name">
            <component :is="name" size="2rem" color="primary" />
            <span class="catalog-label q-mb-none">{{ name }}</span>
          </div>
        </div>
      </q-card>`,
  }),
}

const rows = [
  { name: 'Alpha', status: 'Active', usage: 72 },
  { name: 'Beta', status: 'Paused', usage: 18 },
]

export const TableCells = {
  render: () => ({
    setup: () => ({ rows }),
    template: `
      <q-table flat bordered title="QTr / QTh / QTd slots" :rows="rows" row-key="name" hide-pagination
        :columns="[{ name: 'name', label: 'Name', field: 'name', align: 'left' }, { name: 'status', label: 'Status', field: 'status' }, { name: 'usage', label: 'Usage', field: 'usage', align: 'right' }]">
        <template #header="props">
          <q-tr :props="props">
            <q-th v-for="col in props.cols" :key="col.name" :props="props">{{ col.label }}</q-th>
          </q-tr>
        </template>
        <template #body="props">
          <q-tr :props="props">
            <q-td key="name" :props="props">{{ props.row.name }}</q-td>
            <q-td key="status" :props="props"><q-badge :label="props.row.status" /></q-td>
            <q-td key="usage" :props="props">{{ props.row.usage }}%</q-td>
          </q-tr>
        </template>
      </q-table>`,
  }),
}
