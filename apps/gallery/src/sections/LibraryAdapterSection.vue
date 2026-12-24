<script setup lang="ts">
import { coreReadme, type LibraryAdapter } from '../adapters'
import CodeBlock from '../components/CodeBlock.vue'
import InlineCode from '../components/InlineCode.vue'
import PageLink from '../components/PageLink.vue'

defineProps<{ adapter: LibraryAdapter }>()

const install = 'pnpm add @osmova/design-system@alpha'
</script>

<template>
  <div class="site-page" :data-test="`ods-site-adapter-${adapter.tab}`">
    <header class="site-page__section">
      <div class="site-page__title">
        <h1 :id="`page-${adapter.tab}`" tabindex="-1" class="text-h4 ods-display q-my-none">{{ adapter.name }}</h1>
        <q-badge outline>Alpha</q-badge>
      </div>
      <p class="site-page__lede">{{ adapter.summary }}</p>
    </header>

    <section class="site-page__section" :aria-labelledby="`${adapter.tab}-install`">
      <h2 :id="`${adapter.tab}-install`" class="text-h6 ods-display q-my-none">Install</h2>
      <p><InlineCode :text="adapter.requires" /> {{ adapter.delivery ?? 'The adapter ships in the core package.' }} In alpha, names and file paths can still change.</p>
      <CodeBlock :code="install" />
    </section>

    <section v-for="(step, index) in adapter.steps" :key="step.title" class="site-page__section" :aria-labelledby="`${adapter.tab}-step-${index}`">
      <h2 :id="`${adapter.tab}-step-${index}`" class="text-h6 ods-display q-my-none">{{ step.title }}</h2>
      <p><InlineCode :text="step.text" /></p>
      <CodeBlock v-for="block in step.blocks" :key="block.code" :label="block.label" :code="block.code" />
    </section>

    <section class="site-page__section" :aria-labelledby="`${adapter.tab}-runtime`">
      <h2 :id="`${adapter.tab}-runtime`" class="text-h6 ods-display q-my-none">Runtime</h2>
      <p v-if="adapter.runtime">{{ adapter.runtime }}</p>
      <p v-else>
        The variant and the light or dark scheme are attributes on <code>&lt;html&gt;</code>. The core runtime writes
        them; see the <PageLink to="runtime" label="Runtime" /> page.
      </p>
    </section>

    <section class="site-page__section" :aria-labelledby="`${adapter.tab}-limits`">
      <h2 :id="`${adapter.tab}-limits`" class="text-h6 ods-display q-my-none">Limits</h2>
      <ul class="site-page__list">
        <li v-for="limit in adapter.limits" :key="limit"><InlineCode :text="limit" /></li>
        <li>The package names its fonts but does not include the font files. Your app loads them.</li>
      </ul>
      <p>Tested with {{ adapter.tested }}</p>
      <div class="site-page__actions">
        <q-btn v-if="adapter.consumerGuide" flat no-caps type="a" :href="adapter.consumerGuide" target="_blank" rel="noopener" :label="adapter.guideLabel ?? 'Consumer guide'" />
        <q-btn flat no-caps type="a" :href="coreReadme" target="_blank" rel="noopener" label="Package README" />
      </div>
    </section>
  </div>
</template>
