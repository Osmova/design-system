<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { ppArrowSquareOut, ppMagnifyingGlass } from 'quasar-extras-svg-icons/phosphor-icons-v2'
import { parseGalleryHash } from '../../gallery-url'
import { CATALOG_FAMILIES, catalogEntries, type CatalogEntry, type CatalogFamily } from './catalog-index'

const query = ref('')
const jumpBar = ref<HTMLElement | null>(null)
const headerHeight = ref(0)
let headerObserver: ResizeObserver | undefined
const componentCount = catalogEntries.filter(entry => !entry.plugin).length
const pluginCount = catalogEntries.length - componentCount

const compact = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')

const matches = (entry: CatalogEntry, needle: string) =>
  !needle
  || compact(entry.name).includes(compact(needle))
  || entry.purpose.toLowerCase().includes(needle)
  || entry.family.toLowerCase().includes(needle)

const visible = computed(() => {
  const needle = (query.value ?? '').trim().toLowerCase()
  return catalogEntries.filter(entry => matches(entry, needle))
})

const groups = computed(() => CATALOG_FAMILIES
  .map(family => ({ family, entries: visible.value.filter(entry => entry.family === family) }))
  .filter(group => group.entries.length))

const familyCount = (family: CatalogFamily) => visible.value.filter(entry => entry.family === family).length

function hashWith(tab: string, sample?: string) {
  const { params } = parseGalleryHash(window.location.hash)
  params.delete('sample')
  if (sample) params.set('sample', sample)
  const search = params.toString()
  return `#${tab}${search ? `?${search}` : ''}`
}

function scrollTo(target: HTMLElement, smooth = true) {
  const offset = headerHeight.value + (jumpBar.value?.offsetHeight ?? 0) + 24
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset, behavior: smooth && !reduced ? 'smooth' : 'auto' })
}

function reveal(name: string, smooth = true) {
  const target = document.querySelector<HTMLElement>(`[data-catalog-sample~="${name}"]`)
  if (!target) return
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
  scrollTo(target, smooth)
  target.focus({ preventScroll: true })
}

function openSample(entry: CatalogEntry) {
  if (entry.plugin) {
    window.location.hash = hashWith('plugins')
    return
  }
  window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${hashWith('catalog', entry.name)}`)
  reveal(entry.name)
}

function jump(family: CatalogFamily) {
  const target = document.querySelector<HTMLElement>(`[data-catalog-family="${family}"]`)
  if (target) scrollTo(target)
}

onMounted(async () => {
  const header = document.querySelector<HTMLElement>('.gallery-header')
  if (header) {
    headerObserver = new ResizeObserver(() => { headerHeight.value = header.offsetHeight })
    headerObserver.observe(header)
  }
  const sample = parseGalleryHash(window.location.hash).params.get('sample')
  if (!sample) return
  await nextTick()
  requestAnimationFrame(() => reveal(sample, false))
})

onBeforeUnmount(() => headerObserver?.disconnect())
</script>

<template>
  <nav ref="jumpBar" class="catalog-jump" :style="{ top: `calc(${headerHeight}px + var(--qds-space-sm))` }" aria-label="Catalog families" data-test="qds-catalog-jump">
    <q-btn
      v-for="family in CATALOG_FAMILIES"
      :key="family"
      flat
      dense
      no-caps
      class="catalog-jump__item"
      :disable="!familyCount(family)"
      :data-catalog-jump="family"
      @click="jump(family)"
    >
      {{ family }}
      <span class="catalog-jump__count">{{ familyCount(family) }}</span>
    </q-btn>
  </nav>

  <q-card class="catalog-card q-pa-lg" data-test="qds-catalog-index">
    <div class="catalog-heading q-mb-md">
      <div>
        <div class="text-overline qds-text-muted">Quasar catalog</div>
        <h2 class="text-h5 qds-display q-my-none">Every Quasar component, styled by the design system</h2>
        <p class="qds-text-muted q-mt-sm q-mb-none catalog-index__lead">
          {{ componentCount }} components and {{ pluginCount }} visual plugins. Each entry jumps to a live sample on this page
          and opens its interactive Storybook playground.
        </p>
      </div>
      <q-input
        v-model="query"
        dense
        outlined
        clearable
        type="search"
        label="Filter components"
        class="catalog-index__filter"
        data-test="qds-catalog-index-filter"
      >
        <template #prepend><q-icon :name="ppMagnifyingGlass" size="1.125rem" /></template>
      </q-input>
    </div>

    <div class="qds-text-muted text-caption q-mb-md" aria-live="polite" data-test="qds-catalog-index-count">
      {{ visible.length }} of {{ catalogEntries.length }} entries
    </div>

    <section
      v-for="group in groups"
      :key="group.family"
      class="catalog-index__family"
      :data-catalog-family="group.family"
      :aria-label="group.family"
    >
      <h3 class="catalog-index__family-title">{{ group.family }}</h3>
      <ul class="catalog-index__list">
        <li v-for="entry in group.entries" :key="entry.name" class="catalog-index__entry" :data-catalog-entry="entry.name">
          <a
            class="catalog-index__main"
            :href="entry.plugin ? '#plugins' : `#catalog?sample=${entry.name}`"
            :title="entry.plugin ? 'Open the plugins page' : 'Jump to the live sample'"
            data-test="qds-catalog-index-sample"
            @click.prevent="openSample(entry)"
          >
            <code class="catalog-index__name">{{ entry.name }}</code>
            <span class="catalog-index__purpose">{{ entry.purpose }}</span>
          </a>
          <a class="catalog-index__story" :href="entry.storybook" :aria-label="`Open ${entry.name} in Storybook`" data-test="qds-catalog-index-storybook">
            Storybook
            <q-icon :name="ppArrowSquareOut" size="0.875rem" />
          </a>
        </li>
      </ul>
    </section>

    <div v-if="!groups.length" class="qds-text-muted q-py-lg text-center" data-test="qds-catalog-index-empty">
      No component matches “{{ query }}”.
    </div>
  </q-card>
</template>

<style scoped>
.catalog-jump {
  position: sticky;
  z-index: 2;
  display: flex;
  gap: var(--qds-space-xs);
  overflow-x: auto;
  padding: var(--qds-space-xs);
  border: 1px solid var(--qds-chrome-border);
  border-radius: var(--qds-radius-lg);
  background: var(--qds-chrome-surface-strong);
  box-shadow: var(--qds-chrome-shadow);
  scrollbar-width: none;
}

@media (min-width: 600px) {
  .catalog-jump {
    flex-wrap: wrap;
  }
}

@media (max-width: 599px) {
  .catalog-jump {
    padding-inline-end: 2.5rem;
    mask-image: linear-gradient(to right, #000 calc(100% - 2.5rem), transparent);
  }
}

.catalog-jump__item {
  flex: none;
}

.catalog-jump__count {
  margin-inline-start: var(--qds-space-xs);
  color: var(--qds-text-muted);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.catalog-index__lead {
  max-width: 44rem;
}

.catalog-index__filter {
  width: 16rem;
}

.catalog-index__family + .catalog-index__family {
  margin-top: var(--qds-space-lg);
}

.catalog-index__family-title {
  margin: 0 0 var(--qds-space-sm);
  color: var(--qds-text-muted);
  font-size: 0.8125rem;
  font-weight: 650;
  letter-spacing: 0.04em;
  line-height: 1.125rem;
  text-transform: uppercase;
}

.catalog-index__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(19rem, 1fr));
  gap: var(--qds-space-sm);
  margin: 0;
  padding: 0;
  list-style: none;
}

.catalog-index__entry {
  display: flex;
  min-width: 0;
  align-items: stretch;
  border: 1px solid var(--qds-border-subtle);
  border-radius: var(--qds-radius-md);
}

.catalog-index__main,
.catalog-index__story {
  border-radius: var(--qds-radius-md);
  color: inherit;
  text-decoration: none;
  transition: background-color var(--qds-motion-duration-fast);
}

.catalog-index__main:hover,
.catalog-index__story:hover {
  background: var(--qds-state-hover);
}

.catalog-index__main {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  padding: var(--qds-space-sm) var(--qds-space-md);
}

.catalog-index__name {
  color: var(--qds-text-strong);
  font-size: 0.875rem;
  font-weight: 650;
}

.catalog-index__purpose {
  color: var(--qds-text-muted);
  font-size: 0.8125rem;
  line-height: 1.125rem;
}

.catalog-index__story {
  display: flex;
  flex: none;
  align-items: center;
  align-self: center;
  gap: var(--qds-space-xs);
  margin-inline-end: var(--qds-space-sm);
  padding: var(--qds-space-xs) var(--qds-space-sm);
  border-radius: var(--qds-radius-control);
  color: var(--qds-color-primary);
  font-size: 0.8125rem;
  font-weight: 600;
}

@media (max-width: 640px) {
  .catalog-index__filter {
    width: 100%;
  }

  .catalog-index__list {
    grid-template-columns: 1fr;
  }
}
</style>
