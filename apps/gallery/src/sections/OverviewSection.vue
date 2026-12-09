<script setup lang="ts">
import { DESIGN_SYSTEM_VARIANTS } from '@osmova/quasar-design-system'
import { adapters } from '../adapters'

const variantCount = Object.keys(DESIGN_SYSTEM_VARIANTS).length

const core = [
  { tab: 'tokens', title: 'Tokens', text: 'Every colour, surface, space, radius, shadow and motion value as an --ods-* custom property.' },
  { tab: 'variants', title: 'Variants', text: `${variantCount} moods over the same token names, each in light and dark.` },
  { tab: 'runtime', title: 'Runtime', text: 'Light, dark or system mode and the active variant, kept in sync with the system setting and remembered.' },
]

const foundations = [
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
      <h1 class="text-h4 ods-display q-my-none">Osmova Design System</h1>
      <p class="site-page__lede">
        One visual language for several UI libraries. A framework-neutral core holds the design tokens, {{ variantCount }} variants
        and a light/dark/system runtime. Adapters carry it into each library’s own components, so you keep writing that
        library’s markup.
      </p>
      <q-banner rounded class="ods-tonal" data-test="ods-site-status">
        Version 1.0 is in alpha. The Quasar adapter is available today; other adapters are planned and listed below.
      </q-banner>
    </header>

    <section class="site-page__section" aria-labelledby="overview-core">
      <h2 id="overview-core" class="text-h6 ods-display q-my-none">Core</h2>
      <div class="site-page__grid">
        <q-card v-for="item in core" :key="item.tab" flat bordered class="site-page__card q-pa-md">
          <div class="text-subtitle1 text-weight-medium">{{ item.title }}</div>
          <p>{{ item.text }}</p>
          <div class="site-page__actions">
            <q-btn flat no-caps type="a" :href="`#${item.tab}`" :label="`Open ${item.title.toLowerCase()}`" />
          </div>
        </q-card>
      </div>
      <div class="site-page__actions">
        <q-btn v-for="item in foundations" :key="item.tab" outline no-caps type="a" :href="`#${item.tab}`" :label="item.title" />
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
            <q-btn flat no-caps type="a" :href="`#${adapter.tab}`" :label="`${adapter.name} adapter`" />
          </div>
        </q-card>
      </div>
    </section>
  </div>
</template>
