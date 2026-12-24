<script setup lang="ts">
import CatalogActions from './catalog/CatalogActions.vue'
import CatalogComplexMedia from './catalog/CatalogComplexMedia.vue'
import CatalogEssentials from './catalog/CatalogEssentials.vue'
import CatalogForms from './catalog/CatalogForms.vue'
import CatalogIdentity from './catalog/CatalogIdentity.vue'
import CatalogIndex from './catalog/CatalogIndex.vue'
import CatalogIntro from './catalog/CatalogIntro.vue'
import CatalogLoadingData from './catalog/CatalogLoadingData.vue'
import CatalogShellOverlays from './catalog/CatalogShellOverlays.vue'
</script>

<template>
  <div class="catalog-section column no-wrap">
    <!-- The index keeps whole-pixel heights and new sample cards follow the existing ones,
         so the pinned sample crops below keep their sub-pixel placement. -->
    <CatalogIndex />
    <CatalogIntro />
    <CatalogActions />
    <CatalogIdentity />
    <CatalogForms />
    <CatalogLoadingData />
    <CatalogComplexMedia />
    <CatalogEssentials />
    <CatalogShellOverlays />
  </div>
</template>

<style>
.catalog-section {
  gap: var(--ods-space-lg);
}

.catalog-card {
  border: 1px solid var(--ods-chrome-border);
}

.catalog-heading,
.catalog-grid,
.catalog-form {
  display: grid;
  gap: var(--ods-space-md);
}

.catalog-heading {
  grid-template-columns: 1fr auto;
  align-items: start;
}

.catalog-heading > .q-badge {
  justify-self: start;
}

.catalog-grid--two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.catalog-grid--three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.catalog-demo {
  min-width: 0;
  padding: var(--ods-space-md);
  border: 1px solid var(--ods-chrome-border-soft);
  border-radius: var(--ods-radius-lg);
  background: var(--ods-chrome-surface);
  box-shadow: var(--ods-chrome-shadow);
}

.catalog-demo--wide {
  grid-column: span 2;
}

.q-panel:has(> .q-tab-panel > .catalog-section) {
  overflow: visible;
}

.catalog-section [data-catalog-sample]:focus-visible {
  outline: var(--ods-focus-ring-width) solid var(--ods-stroke-focus);
  outline-offset: var(--ods-focus-ring-offset);
}

/* Glass frames a demo with a hairline and a radius concentric with its card, never a second fill. */
.ods-variant-glass .catalog-demo {
  border-color: var(--ods-border-subtle);
  border-radius: var(--ods-radius-control);
  background: transparent;
  box-shadow: none;
}

.catalog-label {
  margin-bottom: var(--ods-space-sm);
  color: var(--ods-text-muted);
  font-size: 0.875rem;
  font-weight: 650;
}

.catalog-panel.q-tab-panels .q-tab-panel {
  padding: var(--ods-space-md);
}

.catalog-panel,
.catalog-bar,
.catalog-scroll-box,
.catalog-splitter,
.catalog-pull-box,
.catalog-edit-target,
.catalog-loading-box {
  border: 1px solid var(--ods-chrome-border-soft);
  border-radius: var(--ods-radius-md);
  background: var(--ods-chrome-surface);
}

.catalog-bar {
  color: var(--ods-text);
}

.ods-variant-glass .catalog-bar {
  border: 0;
}

.catalog-fab-stage {
  display: flex;
  min-height: 5rem;
  align-items: center;
}

@media (max-width: 599px) {
  .catalog-fab-stage {
    min-height: 11rem;
    align-items: flex-start;
  }
}

.catalog-picker {
  width: 100%;
  min-width: 0;
  max-width: 21rem;
}

.catalog-edit-target,
.catalog-loading-box,
.catalog-pull-box {
  min-height: 5rem;
  padding: var(--ods-space-md);
}

.catalog-loading-box {
  position: relative;
}

.catalog-media {
  overflow: hidden;
  border-radius: var(--ods-radius-lg);
}

.catalog-video {
  max-width: 40rem;
  margin-inline: auto;
}

.catalog-media-caption {
  padding: var(--ods-space-sm) var(--ods-space-md);
  color: white;
  background: linear-gradient(transparent, rgb(0 0 0 / 0.62));
}

.catalog-image {
  width: min(100%, 32rem);
  border-radius: var(--ods-radius-lg);
}

@media (max-width: 960px) {
  .catalog-grid--two,
  .catalog-grid--three {
    grid-template-columns: 1fr;
  }

  .catalog-demo--wide {
    grid-column: auto;
  }
}

@media (max-width: 640px) {
  /* Leave room for native 290px portrait pickers by reducing wrapper padding,
     not the component's native geometry. */
  .catalog-section .catalog-card.q-pa-lg { padding: var(--ods-space-sm); }
  .catalog-section .catalog-demo { padding: var(--ods-space-xs); }
  /* Room for 290px pickers stays; the rounder corner no longer cuts into the sample. */
  .ods-variant-zen .catalog-demo { border-radius: var(--ods-radius-sm); }
  .catalog-heading {
    grid-template-columns: 1fr;
  }
}
</style>
