<script setup lang="ts">
import { ref } from 'vue'
import { ppArrowUp, ppCalendarBlank, ppList, ppPlus } from 'quasar-extras-svg-icons/phosphor-icons-v2'
import type { QTableColumn } from 'quasar'

const drawer = ref(true)
const page = ref(3)
const dialog = ref(false)
const date = ref('2026/12/07')
const menuItems = ['Duplicate', 'Rename', 'Archive']

const columns: QTableColumn[] = [
  { name: 'name', label: 'Component', field: 'name', align: 'left', sortable: true },
  { name: 'family', label: 'Family', field: 'family', align: 'left' },
  { name: 'states', label: 'States', field: 'states', align: 'right', sortable: true },
]
const rows = [
  { name: 'QBtn', family: 'Actions', states: 6 },
  { name: 'QInput', family: 'Forms', states: 5 },
  { name: 'QTable', family: 'Data display', states: 4 },
  { name: 'QTabs', family: 'Navigation', states: 3 },
  { name: 'QDialog', family: 'Overlays', states: 2 },
  { name: 'QSkeleton', family: 'Feedback', states: 2 },
]
const pagination = ref({ sortBy: 'name', descending: false, page: 1, rowsPerPage: 4 })
</script>

<template>
  <q-card class="catalog-card q-pa-lg">
    <div class="text-h6 ods-display q-mb-md">Layout shell, tables &amp; overlays</div>
    <div class="catalog-grid catalog-grid--three">
      <div class="catalog-demo catalog-demo--full" data-catalog-sample="QLayout QHeader QDrawer QPageContainer QPage QFooter QPageSticky QPageScroller">
        <div class="catalog-label">QLayout with QHeader, QDrawer, QPage, QFooter, QPageSticky &amp; QPageScroller</div>
        <q-layout view="hHh Lpr fFf" container class="catalog-shell" data-test="qds-catalog-layout">
          <q-header bordered>
            <q-toolbar>
              <q-btn flat dense round :icon="ppList" aria-label="Toggle drawer" @click="drawer = !drawer" />
              <q-toolbar-title>Workspace</q-toolbar-title>
            </q-toolbar>
          </q-header>
          <q-drawer v-model="drawer" bordered :width="176" :breakpoint="560">
            <q-list padding role="none">
              <q-item v-for="item in ['Overview', 'Tokens', 'Components']" :key="item" clickable :active="item === 'Components'">
                <q-item-section>{{ item }}</q-item-section>
              </q-item>
            </q-list>
          </q-drawer>
          <q-footer bordered>
            <q-toolbar class="catalog-shell__footer">Footer · synced locally</q-toolbar>
          </q-footer>
          <q-page-container>
            <q-page padding>
              <p v-for="n in 8" :key="n" class="ods-text-muted">
                Page paragraph {{ n }}. Scroll this page to reveal the page scroller in the bottom left corner.
              </p>
              <q-page-sticky position="bottom-right" :offset="[16, 16]">
                <q-btn round unelevated color="primary" :icon="ppPlus" aria-label="Create item" />
              </q-page-sticky>
              <q-page-scroller position="bottom-left" :scroll-offset="120" :offset="[16, 16]">
                <q-btn round unelevated color="secondary" :icon="ppArrowUp" aria-label="Back to top" />
              </q-page-scroller>
            </q-page>
          </q-page-container>
        </q-layout>
      </div>

      <div class="catalog-demo catalog-demo--wide" data-catalog-sample="QTable">
        <div class="catalog-label">QTable</div>
        <q-table
          v-model:pagination="pagination"
          flat
          bordered
          dense
          title="Components"
          row-key="name"
          :rows="rows"
          :columns="columns"
          :rows-per-page-options="[4, 6]"
          data-test="qds-catalog-table"
        />
      </div>

      <div class="catalog-demo" data-catalog-sample="QPagination">
        <div class="catalog-label">QPagination</div>
        <q-pagination v-model="page" :max="6" direction-links color="primary" data-test="qds-catalog-pagination" />
      </div>

      <div class="catalog-demo" data-catalog-sample="QDialog">
        <div class="catalog-label">QDialog</div>
        <q-btn unelevated color="primary" label="Open dialog" no-caps data-test="qds-catalog-dialog-open" @click="dialog = true" />
        <q-dialog v-model="dialog">
          <q-card class="catalog-dialog-card">
            <q-card-section>
              <div class="text-h6">Publish changes?</div>
              <div class="ods-text-muted">The gallery keeps everything local.</div>
            </q-card-section>
            <q-card-actions align="right">
              <q-btn v-close-popup flat no-caps label="Cancel" />
              <q-btn v-close-popup flat no-caps color="primary" label="Publish" />
            </q-card-actions>
          </q-card>
        </q-dialog>
      </div>

      <div class="catalog-demo" data-catalog-sample="QMenu">
        <div class="catalog-label">QMenu</div>
        <q-btn outline color="primary" label="Show actions" no-caps>
          <q-menu>
            <q-list dense role="none" class="catalog-menu-list">
              <q-item v-for="item in menuItems" :key="item" v-close-popup clickable>
                <q-item-section>{{ item }}</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </div>

      <div class="catalog-demo" data-catalog-sample="QTooltip">
        <div class="catalog-label">QTooltip</div>
        <q-btn flat color="primary" label="Hover or focus me" no-caps>
          <q-tooltip>Tooltips follow the surface tokens</q-tooltip>
        </q-btn>
      </div>

      <div class="catalog-demo" data-catalog-sample="QPopupProxy">
        <div class="catalog-label">QPopupProxy</div>
        <q-input v-model="date" outlined dense readonly label="Due date" class="catalog-picker">
          <template #append>
            <q-icon :name="ppCalendarBlank" class="cursor-pointer" aria-label="Pick a date">
              <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                <q-date v-model="date" minimal>
                  <div class="row justify-end">
                    <q-btn v-close-popup flat no-caps color="primary" label="Close" />
                  </div>
                </q-date>
              </q-popup-proxy>
            </q-icon>
          </template>
        </q-input>
      </div>
    </div>
  </q-card>
</template>

<style scoped>
.catalog-demo--full {
  grid-column: 1 / -1;
}

.catalog-shell {
  height: 20rem;
  border: 1px solid var(--ods-chrome-border-soft);
  border-radius: var(--ods-radius-md);
}

.catalog-shell__footer {
  min-height: 2.5rem;
  font-size: 0.8125rem;
}

.catalog-menu-list {
  min-width: 10rem;
}

.catalog-dialog-card {
  width: min(24rem, 90vw);
}
</style>
