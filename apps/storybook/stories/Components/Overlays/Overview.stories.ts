import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { ICONS } from '../../component'

export default { title: 'Components/Overlays/Overview' } satisfies Meta

// No gallery section demos the overlay family yet, so the overview composes the four overlays here.
export const Gallery: StoryObj = {
  render: () => ({
    setup: () => ({ dialog: ref(false), date: ref('2029/08/17'), icons: ICONS }),
    template: `
      <div class="ods-sb-matrix" style="--ods-sb-cell: 14rem">
        <div class="ods-sb-cell" data-state="QMenu"><span class="ods-sb-label">QMenu</span>
          <q-btn color="primary" no-caps label="Open menu">
            <q-menu>
              <q-list style="min-width: 10rem">
                <q-item v-close-popup clickable><q-item-section>Duplicate</q-item-section></q-item>
                <q-item v-close-popup clickable><q-item-section>Move</q-item-section></q-item>
                <q-separator />
                <q-item v-close-popup clickable><q-item-section>Archive</q-item-section></q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </div>
        <div class="ods-sb-cell" data-state="QTooltip"><span class="ods-sb-label">QTooltip</span>
          <q-btn flat round :icon="icons.bell" aria-label="Notifications">
            <q-tooltip>Notifications</q-tooltip>
          </q-btn>
        </div>
        <div class="ods-sb-cell" data-state="QDialog"><span class="ods-sb-label">QDialog</span>
          <q-btn outline color="primary" no-caps label="Open dialog" @click="dialog = true" />
          <q-dialog v-model="dialog">
            <q-card style="min-width: 18rem">
              <q-card-section><div class="text-h6">Dialog</div></q-card-section>
              <q-card-section>Dialog content explains the decision.</q-card-section>
              <q-card-actions align="right">
                <q-btn v-close-popup flat no-caps label="Cancel" />
                <q-btn v-close-popup color="primary" no-caps label="Confirm" />
              </q-card-actions>
            </q-card>
          </q-dialog>
        </div>
        <div class="ods-sb-cell" data-state="QPopupProxy"><span class="ods-sb-label">QPopupProxy</span>
          <q-input v-model="date" label="Date" readonly style="max-width: 12rem">
            <template #append>
              <q-icon :name="icons.star" class="cursor-pointer">
                <q-popup-proxy cover><q-date v-model="date" minimal /></q-popup-proxy>
              </q-icon>
            </template>
          </q-input>
        </div>
      </div>
      <p class="ods-sb-note">Each overlay opens from its trigger and renders in a portal on the body.</p>`,
  }),
}
