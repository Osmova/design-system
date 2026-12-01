<script setup lang="ts">
import { h, ref } from 'vue'
import { QBadge, QBtn, QCard, QCardActions, QCardSection, QCheckbox, QDialog, QDrawer, QIcon, QInput, QItem, QItemLabel, QItemSection, QLayout, QList, QMarkupTable, QMenu, QPage, QPageContainer, QRadio, QSelect, QSeparator, QSkeleton, QSpace, QTab, QTabPanel, QTabPanels, QTabs, QToggle, QTooltip, useQuasar } from 'quasar'
import { Folder, House, Settings } from 'lucide-static'
const name = ref('Alex Morgan')
const checked = ref(true)
const enabled = ref(true)
const density = ref('comfortable')
const fruit = ref('apple')
const tab = ref('account')
const menu = ref(false)
const dialog = ref(false)
const tooltip = ref(false)
const $q = useQuasar()
const openSheet = () => $q.bottomSheet({ title: 'Edit profile', message: 'Make changes to your profile here.', actions: [] })
const invoices = [{ id: 'INV001', status: 'Paid', method: 'Credit Card', amount: '$250.00' }, { id: 'INV002', status: 'Pending', method: 'PayPal', amount: '$150.00' }, { id: 'INV003', status: 'Unpaid', method: 'Bank Transfer', amount: '$350.00' }]
const query = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search)
const lucide = (svg: string) => () => h('svg', { xmlns: 'http://www.w3.org/2000/svg', width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', innerHTML: svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>')) })
const [HouseIcon, FolderIcon, SettingsIcon] = [House, Folder, Settings].map(lucide)
const visible = (family: string) => !query.has('oracle') || query.get('oracle') === family
</script>
<template>
  <section aria-label="Native reference counterparts" data-native="oracle" style="display: grid; gap: 24px; min-width: 0">
    <section v-if="visible('button')" data-oracle="button"><h2>Buttons</h2><q-btn no-caps label="Button" data-case="default" /><q-btn color="secondary" no-caps label="Secondary" /><q-btn outline no-caps label="Outline" /><q-btn flat no-caps label="Ghost" /><q-btn color="negative" no-caps label="Destructive" /></section>
    <section v-if="visible('input')" data-oracle="input"><h2>Inputs</h2><q-input v-model="name" outlined label="Name" data-case="default" /></section>
    <section v-if="visible('selection')" data-oracle="selection"><h2>Selection</h2><q-checkbox v-model="checked" label="Accept terms and conditions" data-case="checked" /><q-radio v-model="density" val="comfortable" label="Comfortable" /><q-radio v-model="density" val="compact" label="Compact" /><q-toggle v-model="enabled" label="Notifications" /><q-select v-model="fruit" outlined label="Fruit" :options="[{ label: 'Apple', value: 'apple' }, { label: 'Banana', value: 'banana' }, { label: 'Orange', value: 'orange' }]" emit-value map-options data-case="select" /></section>
    <section v-if="visible('tabs')" data-oracle="tabs"><h2>Tabs</h2><q-tabs v-model="tab" no-caps><q-tab name="account" label="Account" /><q-tab name="password" label="Password" /><q-tab name="disabled" label="Disabled" disable /></q-tabs><q-tab-panels v-model="tab"><q-tab-panel name="account">Make changes to your account here.</q-tab-panel><q-tab-panel name="password">Change your password here.</q-tab-panel></q-tab-panels></section>
    <section v-if="visible('badge')" data-oracle="badge"><h2>Badges</h2><q-badge color="primary" label="Badge" data-case="default" /><q-badge color="secondary" label="Secondary" /><q-badge outline label="Outline" /><q-badge color="negative" label="Destructive" /></section>
    <section v-if="visible('card')" data-oracle="card"><h2>Card</h2><q-card data-case="default"><q-card-section class="qds-card-header"><h3>Create project</h3><p>Deploy your new project in one click.</p></q-card-section><q-card-section><q-input model-value="My project" outlined label="Name" /></q-card-section><q-card-actions align="between"><q-btn outline no-caps label="Cancel" /><q-btn no-caps label="Deploy" /></q-card-actions></q-card></section>
    <section v-if="visible('table')" data-oracle="table"><h2>Table</h2><q-markup-table><caption>A list of your recent invoices.</caption><thead><tr><th>Invoice</th><th>Status</th><th>Method</th><th>Amount</th></tr></thead><tbody><tr v-for="invoice in invoices" :key="invoice.id"><td class="text-weight-medium">{{ invoice.id }}</td><td>{{ invoice.status }}</td><td>{{ invoice.method }}</td><td>{{ invoice.amount }}</td></tr></tbody><tfoot><tr><td colspan="3">Total</td><td>$750.00</td></tr></tfoot></q-markup-table></section>
    <section v-if="visible('menu')" data-oracle="menu"><h2>Menu</h2><q-btn outline no-caps label="Open menu"><q-menu v-model="menu" data-oracle-popup="menu"><q-list style="width: 13.375rem"><q-item-label header>My account</q-item-label><q-separator /><q-item clickable><q-item-section>Profile</q-item-section><q-item-section side>⇧⌘P</q-item-section></q-item><q-item disable><q-item-section>Billing</q-item-section></q-item><q-item><q-checkbox v-model="enabled" dense label="Show status bar" /></q-item><q-separator /><q-item><q-radio v-model="density" dense val="comfortable" label="Comfortable" /></q-item><q-item><q-radio v-model="density" dense val="compact" label="Compact" /></q-item><q-item clickable><q-item-section>More options</q-item-section><q-item-section side><q-icon :name="$q.iconSet.tabs.right" /></q-item-section><q-menu anchor="top end" self="top start"><q-list><q-item clickable><q-item-section>Settings</q-item-section></q-item><q-item clickable><q-item-section>Help</q-item-section></q-item></q-list></q-menu></q-item><q-separator /><q-item clickable class="text-negative"><q-item-section>Log out</q-item-section></q-item></q-list></q-menu></q-btn></section>
    <section v-if="visible('dialog')" data-oracle="dialog">
      <h2>Dialog</h2><q-btn outline no-caps label="Edit profile" @click="dialog = true" />
      <q-dialog v-model="dialog" aria-labelledby="qds-oracle-dialog-title">
        <q-card data-oracle-popup="dialog" style="width: 512px; max-width: calc(100vw - 32px)">
          <q-card-section>
            <h2 id="qds-oracle-dialog-title" class="q-dialog__title q-ma-none">Edit profile</h2>
            <q-btn class="absolute" style="top: 0.5rem; right: 0.5rem" flat dense round :icon="$q.iconSet.chip.remove" aria-label="Close profile" @click="dialog = false" />
            <p class="q-dialog__message q-mb-none">Make changes to your profile here. Click save when you are done.</p>
          </q-card-section>
          <q-card-section><q-input v-model="name" outlined label="Name" /></q-card-section>
          <q-card-actions align="right"><q-btn outline no-caps label="Cancel" @click="dialog = false" /><q-btn no-caps label="Save changes" @click="dialog = false" /></q-card-actions>
        </q-card>
      </q-dialog>
    </section>
    <section v-if="visible('sidebar')" data-oracle="sidebar">
      <h2>Sidebar</h2>
      <q-card flat bordered data-case="provider" style="overflow: hidden">
        <q-layout container style="height: 320px">
          <q-drawer class="qds-floating-off" :model-value="true" :width="256" :breakpoint="0" show-if-above behavior="desktop">
            <div class="column no-wrap" style="height: 100%">
            <div class="q-pa-sm"><div class="q-px-sm q-py-xs" style="font-weight: 600">Acme workspace</div></div>
            <q-separator />
            <q-list data-case="default">
              <q-item-label header>Application</q-item-label>
              <q-item clickable active><q-item-section avatar><HouseIcon /></q-item-section><q-item-section>Home</q-item-section></q-item>
              <q-item clickable><q-item-section avatar><FolderIcon /></q-item-section><q-item-section>Projects</q-item-section><q-item-section side><q-badge label="12" /></q-item-section></q-item>
              <q-item disable><q-item-section avatar><SettingsIcon /></q-item-section><q-item-section>Settings</q-item-section></q-item>
            </q-list>
            <q-space />
            <div class="q-pa-sm"><div class="q-px-sm q-py-xs text-caption qds-text-muted">Alex Morgan</div></div>
            </div>
          </q-drawer>
          <q-page-container><q-page class="flex flex-center"><p class="qds-text-muted gt-xs">Workspace content</p></q-page></q-page-container>
        </q-layout>
      </q-card>
    </section>
    <section v-if="visible('tooltip')" data-oracle="tooltip"><h2>Tooltip</h2><q-btn outline no-caps label="Hover"><q-tooltip v-model="tooltip" data-oracle-popup="tooltip">Add to library</q-tooltip></q-btn></section>
    <section v-if="visible('sheet')" data-oracle="sheet"><h2>Sheet</h2><q-btn outline no-caps label="Open sheet" @click="openSheet" /></section>
    <section v-if="visible('skeleton')" data-oracle="skeleton"><h2>Skeleton</h2><div style="display: grid; gap: 16px"><q-skeleton type="rect" width="250px" height="1rem" data-case="default" /><q-skeleton type="circle" size="48px" data-case="circle" /></div></section>
    <section v-if="visible('separator')" data-oracle="separator"><h2>Separator</h2><div>Radix primitives<q-separator class="q-my-md" data-case="default" />An open-source UI component library.</div></section>
  </section>
</template>
