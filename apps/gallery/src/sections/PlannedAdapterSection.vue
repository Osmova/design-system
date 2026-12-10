<script setup lang="ts">
import type { Adapter } from '../adapters'
import PageLink from '../components/PageLink.vue'

defineProps<{ adapter: Adapter }>()
</script>

<template>
  <div class="site-page" :data-test="`ods-site-adapter-${adapter.tab}`">
    <header class="site-page__section">
      <div class="site-page__title">
        <h1 :id="`page-${adapter.tab}`" tabindex="-1" class="text-h4 ods-display q-my-none">{{ adapter.name }}</h1>
        <q-badge outline>Planned</q-badge>
      </div>
      <p class="site-page__lede">{{ adapter.summary }}</p>
    </header>

    <section class="site-page__section" aria-labelledby="planned-status">
      <h2 id="planned-status" class="text-h6 ods-display q-my-none">Status</h2>
      <p>
        This adapter is planned and not yet available. Its installation, import order and support levels will appear
        on this page when it ships, with support generated from the test evidence of each release.
      </p>
      <div class="site-page__actions">
        <PageLink to="quasar" look="flat" label="Quasar adapter" />
        <PageLink to="tokens" look="flat" label="Tokens" />
      </div>
    </section>
  </div>
</template>
