<script setup lang="ts">
import { DESIGN_SYSTEM_VARIANTS } from '@osmova/quasar-design-system'
import { adapters } from '../adapters'
import PageLink from '../components/PageLink.vue'
import type { GalleryTab } from '../gallery-url'

const variantCount = Object.keys(DESIGN_SYSTEM_VARIANTS).length

const core: { tab: GalleryTab, title: string, text: string }[] = [
  { tab: 'tokens', title: 'Tokens', text: 'Colour, surface, space, radius, shadow and motion values as --ods-* custom properties.' },
  { tab: 'variants', title: 'Variants', text: `${variantCount} moods over the same token names, each in light and dark.` },
  { tab: 'runtime', title: 'Runtime', text: 'Light, dark or system mode and the active variant, kept in sync with the system setting; apps can persist the choice.' },
]

const foundations: { tab: GalleryTab, title: string }[] = [
  { tab: 'typography', title: 'Typography' },
  { tab: 'icons', title: 'Icons' },
  { tab: 'fonts', title: 'Fonts' },
  { tab: 'scenes', title: 'Scenes' },
  { tab: 'compare', title: 'Compare' },
]
</script>

<template>
  <div class="site-page" data-test="ods-site-overview">
    <header class="site-page__section">
      <h1 id="page-overview" tabindex="-1" class="text-h4 ods-display q-my-none">Osmova Design System</h1>
      <p class="site-page__lede">
        One visual language, designed for several UI libraries: design tokens, {{ variantCount }} variants and a
        light/dark/system runtime. An adapter carries them into a library’s own components; Quasar is the first.
      </p>
      <q-banner rounded data-test="ods-site-status">
        Version 1.0 is in alpha. Today the tokens, variants and runtime ship in the Quasar package; a framework-neutral
        core package and the other adapters are in development.
      </q-banner>
    </header>

    <section class="site-page__section" aria-labelledby="overview-core">
      <h2 id="overview-core" class="text-h6 ods-display q-my-none">Core</h2>
      <div class="site-page__grid">
        <q-card v-for="item in core" :key="item.tab" flat bordered class="site-page__card q-pa-md">
          <div class="text-subtitle1 text-weight-medium">{{ item.title }}</div>
          <p>{{ item.text }}</p>
          <div class="site-page__actions">
            <PageLink :to="item.tab" look="flat" :label="`Open ${item.title.toLowerCase()}`" />
          </div>
        </q-card>
      </div>
      <div class="site-page__actions">
        <PageLink v-for="item in foundations" :key="item.tab" :to="item.tab" look="outline" :label="item.title" />
      </div>
    </section>

    <section class="site-page__section" aria-labelledby="overview-adapters">
      <h2 id="overview-adapters" class="text-h6 ods-display q-my-none">Adapters</h2>
      <div class="site-page__grid">
        <q-card
          v-for="adapter in adapters"
          :key="adapter.tab"
          flat
          bordered
          class="site-page__card q-pa-md"
          :data-test="`ods-site-adapter-card-${adapter.tab}`"
        >
          <div class="site-page__row">
            <div class="text-subtitle1 text-weight-medium">{{ adapter.name }}</div>
            <q-badge :color="adapter.status === 'available' ? 'positive' : undefined" :outline="adapter.status === 'planned'">
              {{ adapter.status === 'available' ? 'Available' : 'Planned' }}
            </q-badge>
          </div>
          <p>{{ adapter.summary }}</p>
          <div class="site-page__actions">
            <PageLink :to="adapter.tab" look="flat" :label="`${adapter.name} adapter`" />
          </div>
        </q-card>
      </div>
    </section>
  </div>
</template>
