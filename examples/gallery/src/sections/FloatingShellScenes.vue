<script setup lang="ts">
import { ref } from 'vue'
import { QdsDrawer, QdsFooter, QdsHeader } from '@osmova/quasar-design-system/layout'
import { ppCalendarBlank, ppFolder, ppGear, ppHouse, ppList, ppMagnifyingGlass } from 'quasar-extras-svg-icons/phosphor-icons-v2'

type Shell = { key: 'docked' | 'floating' | 'inset' | 'rail', label: string, floating?: boolean, inset?: boolean, mini?: boolean }

const shells: Shell[] = [
  { key: 'docked', label: 'Docked', floating: false },
  { key: 'floating', label: 'Floating', floating: true },
  { key: 'inset', label: 'Inset', inset: true },
  { key: 'rail', label: 'Floating rail', floating: true, mini: true },
]
const nav = [
  { icon: ppHouse, label: 'Overview', active: true },
  { icon: ppCalendarBlank, label: 'Schedule', badge: 3 },
  { icon: ppGear, label: 'Settings' },
]
const open = ref(true)
</script>

<template>
  <section class="shell-scenes" data-test="qds-shell-scenes" aria-labelledby="qds-shell-scenes-title">
    <h2 id="qds-shell-scenes-title" class="text-h6 q-my-none">Shell: docked, floating and inset</h2>
    <div v-for="shell in shells" :key="shell.key" class="shell-scene" :data-test="`qds-shell-${shell.key}`">
      <div class="shell-scene__label text-caption">{{ shell.label }}</div>
      <q-layout view="hHh Lpr fFf" container class="shell-scene__frame">
        <QdsHeader :floating="shell.inset ? false : shell.floating">
          <q-toolbar>
            <q-btn flat round dense :icon="ppList" aria-label="Toggle navigation" />
            <q-toolbar-title>Workspace</q-toolbar-title>
            <q-btn flat round dense :icon="ppMagnifyingGlass" aria-label="Search" />
          </q-toolbar>
        </QdsHeader>
        <QdsDrawer
          v-model="open"
          behavior="desktop"
          :floating="shell.inset ? undefined : shell.floating"
          :mini="shell.mini || $q.screen.lt.sm"
          :class="{ 'qds-inset': shell.inset }"
          :aria-label="`${shell.label} navigation`"
        >
          <q-list>
            <q-item-label header>Workspace</q-item-label>
            <q-item v-for="item in nav" :key="item.label" clickable :active="item.active">
              <q-item-section avatar><q-icon :name="item.icon" /></q-item-section>
              <q-item-section>{{ item.label }}</q-item-section>
              <q-item-section v-if="item.badge" side><q-badge :label="item.badge" /></q-item-section>
            </q-item>
            <q-expansion-item :icon="ppFolder" label="Projects" default-opened>
              <q-item clickable dense :inset-level="1"><q-item-section>Alpha</q-item-section></q-item>
              <q-item clickable dense :inset-level="1"><q-item-section>Beta</q-item-section></q-item>
            </q-expansion-item>
          </q-list>
        </QdsDrawer>
        <q-page-container>
          <q-page class="q-pa-md">
            <p class="q-mb-none">Page content keeps its offsets: the gap sits inside the measured shell.</p>
          </q-page>
        </q-page-container>
        <QdsFooter :floating="shell.inset ? false : shell.floating">
          <q-toolbar class="text-caption">Synced just now</q-toolbar>
        </QdsFooter>
      </q-layout>
    </div>
  </section>
</template>

<style scoped>
.shell-scenes {
  display: grid;
  gap: var(--qds-space-md);
}

.shell-scene__label {
  margin-block-end: var(--qds-space-xs);
  color: var(--qds-fg-muted);
}

.shell-scene__frame {
  height: 22rem;
  border: var(--qds-border-width-control) solid var(--qds-stroke-subtle);
  border-radius: var(--qds-radius-box);
  overflow: hidden;
}
</style>
