<script setup lang="ts">
import CodeBlock from '../components/CodeBlock.vue'
import { catalogLinks } from '../catalog-links'
import PageLink from '../components/PageLink.vue'
import { quasarPages } from '../site-nav'

const guide = 'https://github.com/Osmova/design-system/blob/develop/packages/quasar/docs/guide.md'

// 1.0 prereleases publish under the alpha dist-tag.
const install = 'pnpm add @osmova/quasar-design-system@alpha'

const order = `import 'quasar/src/css/index.sass'
import '@osmova/quasar-design-system/css'`

const variant = `// Instead of '@osmova/quasar-design-system/css'
import '@osmova/quasar-design-system/css/variants/zen'

// Start the runtime on the variant you loaded
configureDesignSystem(app, { mode: 'system', variant: 'zen', persist: true })`

const all = `// Every variant, as SCSS source (needs Sass), for switching at runtime
import '@osmova/quasar-design-system/css/all'`

const layeredCss = `/* quasar-layered.css */
@layer ods-important, quasar, ods;
@import 'quasar/dist/quasar.css' layer(quasar);`

const layeredTs = `import './quasar-layered.css'
import '@osmova/quasar-design-system/css/layered'`

const runtime = `import { configureDesignSystem, odsIconSet } from '@osmova/quasar-design-system'

app.use(Quasar, { iconSet: odsIconSet })
// With the default bundle; use the variant whose stylesheet you load
configureDesignSystem(app, { mode: 'system', variant: 'default', persist: true })`

const sass = `// quasar.variables.scss
@use '@osmova/quasar-design-system/quasar-variables' as *;`

</script>

<template>
  <div class="site-page" data-test="ods-site-adapter-quasar">
    <header class="site-page__section">
      <div class="site-page__title">
        <h1 id="page-quasar" tabindex="-1" class="text-h4 ods-display q-my-none">Quasar</h1>
        <q-badge color="positive">Available</q-badge>
      </div>
      <p class="site-page__lede">
        <code>@osmova/quasar-design-system</code> restyles Quasar 2’s own components with the design tokens, in every
        variant, so you keep writing plain Quasar markup. The <code>shadcn</code> variant needs Quasar 2.35 or later.
        Windows are optional: they need the <code>@quasar/quasar-ui-qwindow</code> package, its extension stylesheet and
        the <code>OdsWindow</code> component.
      </p>
    </header>

    <section class="site-page__section" aria-labelledby="quasar-install">
      <h2 id="quasar-install" class="text-h6 ods-display q-my-none">Install</h2>
      <CodeBlock :code="install" />
    </section>

    <section class="site-page__section" aria-labelledby="quasar-order">
      <h2 id="quasar-order" class="text-h6 ods-display q-my-none">Import order</h2>
      <p>
        The default bundle is unlayered, like Quasar’s CSS, so it wins by coming <strong>after</strong> Quasar.
        Always import it after Quasar’s CSS.
      </p>
      <CodeBlock :code="order" />
      <p>The default bundle holds the default variant. Each other variant ships as a complete stylesheet; load one in place of the default bundle and start the runtime on it:</p>
      <CodeBlock :code="variant" />
      <p>
        With a single variant stylesheet, only that variant can render. A persisted choice of another variant needs its
        stylesheet loaded too, so offer only the variants you load.
      </p>
      <p>To switch variants at runtime, load every variant at once, or swap the variant stylesheet before switching (see the guide):</p>
      <CodeBlock :code="all" />
    </section>

    <section class="site-page__section" aria-labelledby="quasar-layered">
      <h2 id="quasar-layered" class="text-h6 ods-display q-my-none">Layered alternative</h2>
      <p>
        If your app puts Quasar in a cascade layer, use the layered bundle instead and declare the layer order before
        importing anything. Pick one path: never mix the layered and unlayered bundles.
      </p>
      <CodeBlock :code="layeredCss" />
      <CodeBlock :code="layeredTs" />
    </section>

    <section class="site-page__section" aria-labelledby="quasar-runtime">
      <h2 id="quasar-runtime" class="text-h6 ods-display q-my-none">Runtime</h2>
      <p>
        <code>configureDesignSystem</code> sets up light, dark and system mode, keeps Quasar’s dark mode in sync,
        applies the variant and remembers the choice. See the <PageLink to="runtime" label="Runtime" /> page for the behaviour.
      </p>
      <CodeBlock :code="runtime" />
      <p>For deeper integration, use the Sass variables in your app’s Quasar variables file:</p>
      <CodeBlock :code="sass" />
    </section>

    <section class="site-page__section" aria-labelledby="quasar-gallery">
      <h2 id="quasar-gallery" class="text-h6 ods-display q-my-none">Components and examples</h2>
      <p>The pages below render real Quasar components with this adapter; Window uses the optional window package. Switch the variant and theme in the header to compare.</p>
      <div class="site-page__actions">
        <PageLink v-for="page in quasarPages" :key="page.name" :to="page.name" look="outline" :label="page.label" />
      </div>
      <div class="site-page__actions">
        <q-btn
          v-for="link in catalogLinks"
          :key="link.name"
          flat
          no-caps
          type="a"
          :href="link.href"
          :label="`${link.label} catalog`"
        />
        <q-btn flat no-caps type="a" :href="guide" target="_blank" rel="noopener" label="Guide" />
      </div>
    </section>

    <section class="site-page__section" aria-labelledby="quasar-support">
      <h2 id="quasar-support" class="text-h6 ods-display q-my-none">Support</h2>
      <p>A support matrix per variant and component will be published here, generated from the test evidence of each release.</p>
    </section>
  </div>
</template>
