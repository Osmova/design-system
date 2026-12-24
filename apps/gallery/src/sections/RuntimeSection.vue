<script setup lang="ts">
import { computed } from 'vue'
import { useDesignSystem } from '@osmova/quasar-design-system'
import { coreReadme, libraryAdapters } from '../adapters'
import CodeBlock from '../components/CodeBlock.vue'
import PageLink from '../components/PageLink.vue'

const ds = useDesignSystem()

const state = computed(() => [
  { name: 'Mode', value: ds.mode.value },
  { name: 'Resolved scheme', value: ds.resolvedMode.value },
  { name: 'Variant', value: ds.variant.value },
  ...(ds.variant.value === 'shadcn' ? [{ name: 'Base palette', value: ds.shadcnBaseColor.value }] : []),
  ...(ds.variant.value === 'ink' ? [{ name: 'Ink colour', value: ds.inkColor.value }] : []),
])

const core = `import { createDesignController } from '@osmova/design-system'

const theme = createDesignController({ mode: 'system', variant: 'default' })
theme.start()`

const coreSet = "theme.set({ mode: 'dark' })"

const setup = `// Runtime switching needs every variant loaded: the SCSS source bundle
import '@osmova/quasar-design-system/css/all'
import { configureDesignSystem } from '@osmova/quasar-design-system'

configureDesignSystem(app, { mode: 'system', variant: 'default', persist: true })`

const control = `import { useDesignSystem } from '@osmova/quasar-design-system'

const ds = useDesignSystem()
ds.setMode('dark')       // 'light' | 'dark' | 'system'
ds.setVariant('zen')`
</script>

<template>
  <div class="site-page" data-test="ods-site-runtime">
    <header class="site-page__section">
      <h1 id="page-runtime" tabindex="-1" class="text-h4 ods-display q-my-none">Runtime</h1>
      <p class="site-page__lede">
        The runtime owns the scheme and the variant. It resolves light, dark or system against the operating system
        setting, follows that setting when it changes and applies the active variant. Apps can persist the choice;
        this site does not, so it starts from the system setting unless the address names a mode. Your markup never carries theme classes or attributes: the runtime writes them.
      </p>
    </header>

    <section class="site-page__section" aria-labelledby="runtime-state">
      <h2 id="runtime-state" class="text-h6 ods-display q-my-none">Current state on this page</h2>
      <p>These values change with the variant and theme pickers in the header.</p>
      <q-markup-table flat bordered separator="horizontal" class="runtime-state" data-test="ods-site-runtime-state">
        <tbody>
          <tr v-for="row in state" :key="row.name">
            <th scope="row" class="text-left">{{ row.name }}</th>
            <td><code>{{ row.value }}</code></td>
          </tr>
        </tbody>
      </q-markup-table>
    </section>

    <section class="site-page__section" aria-labelledby="runtime-behaviour">
      <h2 id="runtime-behaviour" class="text-h6 ods-display q-my-none">Behaviour</h2>
      <ul class="site-page__list">
        <li><strong>Mode</strong> is <code>light</code>, <code>dark</code> or <code>system</code>; <code>system</code> follows <code>prefers-color-scheme</code> live.</li>
        <li><strong>Variant</strong> selects one of the moods on the <PageLink to="variants" label="Variants" /> page; every variant reads the same token names.</li>
        <li><strong>Persistence</strong>, when enabled, keeps the choice in local storage, so a returning visitor gets the same look.</li>
        <li><strong>Accessibility</strong> preferences (reduced motion and transparency, forced colours, increased contrast) are respected by the styles, not by the runtime.</li>
      </ul>
    </section>

    <section class="site-page__section" aria-labelledby="runtime-api">
      <h2 id="runtime-api" class="text-h6 ods-display q-my-none">Core runtime</h2>
      <p>
        The core package has a framework-neutral runtime. It writes the variant and the scheme as attributes on
        <code>&lt;html&gt;</code> and remembers the choice. For Vue, <code>@osmova/design-system/vue</code> provides the
        <code>createDesignSystem()</code> plugin and the <code>useDesignSystem()</code> composable.
      </p>
      <CodeBlock label="At app start" :code="core" />
      <CodeBlock label="When the user picks a mode" :code="coreSet" />
      <p>
        To apply the theme before first paint, use the head script from <code>themeBootstrap()</code>; see the
        <a :href="coreReadme" target="_blank" rel="noopener">package README</a>.
      </p>
      <div class="site-page__actions">
        <PageLink v-for="adapter in libraryAdapters" :key="adapter.tab" :to="adapter.tab" look="flat" :label="adapter.link ?? `${adapter.name} adapter`" />
      </div>
    </section>

    <section class="site-page__section" aria-labelledby="runtime-quasar">
      <h2 id="runtime-quasar" class="text-h6 ods-display q-my-none">With Quasar</h2>
      <p>
        The Quasar adapter wraps the core runtime in its own API and also keeps Quasar’s own dark mode in sync.
        <code>setVariant</code> changes classes, not stylesheets: load <code>css/all</code>, or swap the variant stylesheet
        first, as the Quasar guide shows.
      </p>
      <CodeBlock label="At app start" :code="setup" />
      <CodeBlock label="Inside a component’s setup" :code="control" />
      <div class="site-page__actions">
        <PageLink to="quasar" look="flat" label="Quasar adapter" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.runtime-state {
  max-width: 28rem;
}

.runtime-state th {
  width: 12rem;
  font-weight: 500;
}
</style>
