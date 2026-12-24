<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, watch, type Component } from 'vue'
import { useQuasar } from 'quasar'
import {
  PhBookOpenText,
  PhCaretDown,
  PhDeviceMobile,
  PhMoonStars,
  PhMonitor,
  PhPalette,
  PhPenNib,
  PhSidebarSimple,
  PhSun,
  PhTerminal,
  PhSquaresFour,
  PhLeaf,
  PhDrop,
  PhCircle,
} from '@phosphor-icons/vue'
import {
  useDesignSystem,
  DESIGN_SYSTEM_VARIANTS,
  INK_COLORS,
  SHADCN_BASE_COLORS,
  type InkColor,
  type ShadcnBaseColor,
  type DesignSystemMode,
  type DesignSystemVariantName,
} from '@osmova/quasar-design-system'

import TokensSection from './sections/TokensSection.vue'
import TypographySection from './sections/TypographySection.vue'
import ComponentsSection from './sections/ComponentsSection.vue'
import FormsSection from './sections/FormsSection.vue'
import AppsSection from './sections/AppsSection.vue'
import CatalogSection from './sections/CatalogSection.vue'
import CompareSection from './sections/CompareSection.vue'
import IconsSection from './sections/IconsSection.vue'
import FontsSection from './sections/FontsSection.vue'
import PluginsSection from './sections/PluginsSection.vue'
import ScenesSection from './sections/ScenesSection.vue'
import VariantsSection from './sections/VariantsSection.vue'
import WindowSection from './sections/WindowSection.vue'
import OverviewSection from './sections/OverviewSection.vue'
import RuntimeSection from './sections/RuntimeSection.vue'
import QuasarAdapterSection from './sections/QuasarAdapterSection.vue'
import LibraryAdapterSection from './sections/LibraryAdapterSection.vue'
import { libraryAdapters } from './adapters'
import { navGroups, SITE_NAVIGATION } from './site-nav'
import { catalogLinks } from './catalog-links'
import { galleryHash, parseGalleryHash, type GalleryTab } from './gallery-url'

const $q = useQuasar()
const ds = useDesignSystem()

const config = parseGalleryHash(typeof window === 'undefined' ? '' : window.location.hash)
const tab = ref<GalleryTab>(config.tab)
// Compare frames are content-only: chrome and URL writes belong to the host page.
const embedded = config.embed
let applyingUrl = false

const modes: DesignSystemMode[] = ['light', 'dark', 'system']
const variants = Object.values(DESIGN_SYSTEM_VARIANTS)
const modeIcons = {
  light: PhSun,
  dark: PhMoonStars,
  system: PhMonitor,
} as const
const variantIcons: Record<string, Component> = {
  win: PhPalette,
  ink: PhPenNib,
  one: PhDeviceMobile,
  term: PhTerminal,
  shadcn: PhSquaresFour,
  zen: PhLeaf,
  glass: PhDrop,
  default: PhCircle,
}
const isPreview = import.meta.env.VITE_ODS_PREVIEW === '1'
const linkIcons: Record<string, Component> = {
  storybook: PhBookOpenText,
}

const drawerOpen = ref(false)
const themeMenuOpen = ref(false)
const variantMenuOpen = ref(false)
const modeLabels = { light: 'Light', dark: 'Dark', system: 'System' } as const

// QMenu owns autofocus, Escape and refocus; its arbitrary content has no arrow navigation.
function onMenuKeydown(event: KeyboardEvent) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  const items = Array.from((event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role="menuitemradio"]'))
  const current = items.indexOf(document.activeElement as HTMLElement)
  const index = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
    : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
  event.preventDefault()
  items[index]?.focus()
}

const activeVariant = computed(() => variants.find((variant) => variant.name === ds.variant.value) ?? variants[0])

function onMode(mode: DesignSystemMode) {
  ds.setMode(mode)
}

function onVariant(variant: DesignSystemVariantName) {
  ds.setVariant(variant)
}

function onBaseColor(color: ShadcnBaseColor) {
  ds.setShadcnBaseColor(color)
}

function onInkColor(color: InkColor) {
  ds.setInkColor(color)
}

function syncUrl() {
  if (typeof window === 'undefined' || applyingUrl || embedded) return
  const nextHash = galleryHash(tab.value, ds.variant.value, window.location.hash)
  if (window.location.hash !== nextHash) {
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${nextHash}`)
  }
}

function onHashChange() {
  const next = parseGalleryHash(window.location.hash)
  applyingUrl = true
  try {
    tab.value = next.tab
    // Page-only/invalid in-session links retain the ongoing selection.
    if (next.variant) ds.setVariant(next.variant)
    if (next.mode) ds.setMode(next.mode)
    if (next.ink) ds.setInkColor(next.ink)
    if (next.palette) ds.setShadcnBaseColor(next.palette)
  } finally {
    applyingUrl = false
  }
  syncUrl()
}

// The overlay drawer covers the page it just navigated to, including a re-pick.
function closeOverlayDrawer() {
  if (!$q.screen.gt.sm) drawerOpen.value = false
}

function revealActiveGalleryTab() {
  nextTick(() => {
    window.setTimeout(() => {
      document.querySelector<HTMLElement>('.gallery-nav .q-tab--active')?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      })
    }, 0)
  })
}

const pageLabels = Object.fromEntries(navGroups.flatMap(group => group.tabs.map(page => [page.name, page.label])))
let pendingFocus: GalleryTab | null = null

function focusPageHeading() {
  document.getElementById(`page-${tab.value}`)?.focus()
}

// Runs on panel transition and drawer hide; Quasar's transition event is a timer, so the slide is awaited.
async function focusPendingHeading() {
  const target = pendingFocus
  if (target !== tab.value) return
  const slides = document.getAnimations().filter(animation => (animation.effect as KeyframeEffect | null)?.target?.matches('.gallery-panels .q-panel'))
  await Promise.all(slides.map(animation => animation.finished.catch(() => undefined)))
  if (pendingFocus !== target || target !== tab.value) return
  pendingFocus = null
  focusPageHeading()
}

function goToPage(next: GalleryTab) {
  if (next === tab.value) return focusPageHeading()
  pendingFocus = next
  tab.value = next
}

// Keyboard activation in the overlay drawer closes it; focus waits for the drawer to release its scroll lock.
function onDrawerTabKeydown(event: KeyboardEvent, next: GalleryTab) {
  if ((event.key !== 'Enter' && event.key !== ' ') || $q.screen.gt.sm || !drawerOpen.value) return
  event.preventDefault()
  drawerOpen.value = false
  pendingFocus = next
  tab.value = next
}

function panel(name: GalleryTab) {
  return { name, id: `gallery-panel-${name}`, 'aria-labelledby': embedded ? `page-${name}` : `gallery-tab-${name}` }
}

// In-page links share the sidebar's URL handling, then move focus to the destination.
provide(SITE_NAVIGATION, {
  href: (next) => galleryHash(next, ds.variant.value, window.location.hash) || `${window.location.pathname}${window.location.search}`,
  go: goToPage,
})

onMounted(() => {
  window.addEventListener('hashchange', onHashChange)
  window.addEventListener('popstate', onHashChange)
  revealActiveGalleryTab()
})

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', onHashChange)
  window.removeEventListener('popstate', onHashChange)
})

// Synchronous guards keep URL-driven updates atomic and avoid queued feedback.
watch([tab, ds.variant], syncUrl, { flush: 'sync' })
watch(tab, revealActiveGalleryTab)
// Address-driven page changes (back, forward, edited hash) close the overlay drawer too.
watch(tab, closeOverlayDrawer)
</script>

<template>
  <q-layout view="hHh LpR fFf" class="gallery-layout" :class="{ 'gallery--embedded': embedded }">
    <q-header v-if="!embedded" class="gallery-header ods-floating-off">
      <q-toolbar class="ods-glass-bar">
        <q-btn
          flat
          round
          class="gallery-burger"
          aria-label="Pages"
          :aria-expanded="drawerOpen"
          aria-controls="gallery-nav"
          @click="drawerOpen = !drawerOpen"
        >
          <PhSidebarSimple :size="20" weight="duotone" aria-hidden="true" />
        </q-btn>

        <q-toolbar-title class="gallery-title">
          <span class="gallery-title__mark">Osmova</span>
          <span class="gallery-title__sub">Design System</span>
        </q-toolbar-title>

        <div class="gallery-controls">
          <q-btn
            flat
            no-caps
            class="gallery-switcher"
            :aria-label="`Variant: ${activeVariant.label}`"
            aria-haspopup="menu"
            :aria-expanded="variantMenuOpen"
            aria-controls="gallery-variant-menu"
            data-test="qds-variant-switcher"
          >
            <component :is="variantIcons[activeVariant.name] ?? PhPalette" :size="16" weight="duotone" aria-hidden="true" />
            <span class="gallery-switcher__label">{{ activeVariant.label }}</span>
            <PhCaretDown :size="12" weight="bold" class="gallery-switcher__caret" aria-hidden="true" />
            <q-menu
              id="gallery-variant-menu"
              v-model="variantMenuOpen"
              role="menu"
              aria-label="Variant"
              anchor="bottom left"
              self="top left"
              @keydown="onMenuKeydown"
            >
              <q-list class="gallery-variant-menu">
                <q-item
                  v-for="variant in variants"
                  :key="variant.name"
                  v-close-popup
                  clickable
                  :autofocus="ds.variant.value === variant.name"
                  role="menuitemradio"
                  :aria-checked="ds.variant.value === variant.name"
                  :active="ds.variant.value === variant.name"
                  :data-test="`qds-variant-option-${variant.name}`"
                  @click="onVariant(variant.name)"
                >
                  <q-item-section avatar>
                    <component :is="variantIcons[variant.name] ?? PhPalette" :size="18" weight="duotone" aria-hidden="true" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>{{ variant.label }}</q-item-label>
                    <q-item-label v-if="variant.description" caption lines="2">{{ variant.description }}</q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </div>

        <div class="gallery-links">
          <q-btn
            v-for="link in catalogLinks"
            :key="link.name"
            flat
            no-caps
            type="a"
            class="gallery-link"
            :href="link.href"
            :aria-label="link.description"
            :data-test="`qds-link-${link.name}`"
          >
            <component :is="linkIcons[link.name] ?? PhBookOpenText" :size="18" weight="duotone" aria-hidden="true" />
            <span class="gallery-link__label">{{ link.label }}</span>
          </q-btn>
        </div>

        <q-btn
          flat
          round
          class="gallery-theme"
          :aria-label="`Theme: ${modeLabels[ds.mode.value]}`"
          aria-haspopup="menu"
          :aria-expanded="themeMenuOpen"
          aria-controls="gallery-theme-menu"
        >
          <component :is="modeIcons[ds.mode.value]" :size="20" weight="duotone" aria-hidden="true" />
          <q-menu
            id="gallery-theme-menu"
            v-model="themeMenuOpen"
            role="menu"
            aria-label="Theme"
            anchor="bottom right"
            self="top right"
            @keydown="onMenuKeydown"
          >
            <q-list>
              <q-item
                v-for="mode in modes"
                :key="mode"
                v-close-popup
                clickable
                :autofocus="ds.mode.value === mode"
                role="menuitemradio"
                :aria-checked="ds.mode.value === mode"
                :active="ds.mode.value === mode"
                @click="onMode(mode)"
              >
                <q-item-section avatar>
                  <component :is="modeIcons[mode]" :size="18" weight="duotone" aria-hidden="true" />
                </q-item-section>
                <q-item-section>{{ modeLabels[mode] }}</q-item-section>
              </q-item>
            </q-list>
            <template v-if="ds.variant.value === 'shadcn'">
              <q-separator />
              <div class="gallery-palette-slot">
                <q-select
                  :model-value="ds.shadcnBaseColor.value"
                  :options="SHADCN_BASE_COLORS"
                  option-value="name"
                  option-label="label"
                  emit-value
                  map-options
                  dense
                  outlined
                  label="Base palette"
                  aria-label="Shadcn base palette"
                  class="gallery-palette"
                  data-test="qds-shadcn-palette"
                  @update:model-value="onBaseColor"
                />
              </div>
            </template>
            <template v-if="ds.variant.value === 'ink'">
              <q-separator />
              <div class="gallery-palette-slot">
                <q-select
                  :model-value="ds.inkColor.value"
                  :options="INK_COLORS"
                  option-value="name"
                  option-label="label"
                  emit-value
                  map-options
                  dense
                  outlined
                  label="Ink colour"
                  aria-label="Ink colour"
                  class="gallery-palette"
                  data-test="qds-ink-color"
                  @update:model-value="onInkColor"
                />
              </div>
            </template>
          </q-menu>
        </q-btn>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-if="!embedded"
      id="gallery-nav"
      v-model="drawerOpen"
      show-if-above
      bordered
      side="left"
      :width="236"
      class="gallery-drawer"
      @hide="focusPendingHeading"
    >
      <nav aria-label="Site">
      <q-tabs
        v-model="tab"
        vertical
        no-caps
        align="left"
        :indicator-color="activeVariant.name === 'default' ? undefined : 'transparent'"
        class="gallery-tabs gallery-nav"
        @click="closeOverlayDrawer"
      >
        <template v-for="group in navGroups" :key="group.label">
          <div class="gallery-nav__header">{{ group.label }}</div>
          <q-tab
            v-for="page in group.tabs"
            :id="`gallery-tab-${page.name}`"
            :key="page.name"
            :name="page.name"
            :aria-controls="`gallery-panel-${page.name}`"
            @keydown="onDrawerTabKeydown($event, page.name)"
          >
            <span class="gallery-nav__item">
              <component :is="page.icon" class="gallery-nav__icon" aria-hidden="true" weight="duotone" />
              <span class="gallery-nav__label">{{ page.label }}</span>
            </span>
          </q-tab>
        </template>
      </q-tabs>
      </nav>
    </q-drawer>

    <q-page-container>
      <q-page class="gallery-page" :class="{ 'gallery-page--preview': isPreview }" :aria-labelledby="`page-${tab}`">
        <q-tab-panels v-model="tab" animated class="gallery-panels bg-transparent" @transition="focusPendingHeading">
          <q-tab-panel v-bind="panel('overview')"><OverviewSection /></q-tab-panel>
          <q-tab-panel v-bind="panel('runtime')"><RuntimeSection /></q-tab-panel>
          <q-tab-panel v-bind="panel('quasar')"><QuasarAdapterSection /></q-tab-panel>
          <q-tab-panel v-for="adapter in libraryAdapters" :key="adapter.tab" v-bind="panel(adapter.tab)"><LibraryAdapterSection :adapter="adapter" /></q-tab-panel>
          <q-tab-panel v-bind="panel('tokens')"><h1 id="page-tokens" class="gallery-page-title" tabindex="-1">{{ pageLabels.tokens }}</h1><TokensSection /></q-tab-panel>
          <q-tab-panel v-bind="panel('typography')"><h1 id="page-typography" class="gallery-page-title" tabindex="-1">{{ pageLabels.typography }}</h1><TypographySection /></q-tab-panel>
          <q-tab-panel v-bind="panel('compare')"><h1 id="page-compare" class="gallery-page-title" tabindex="-1">{{ pageLabels.compare }}</h1><CompareSection /></q-tab-panel>
          <q-tab-panel v-bind="panel('components')"><h1 id="page-components" class="gallery-page-title" tabindex="-1">{{ pageLabels.components }}</h1><ComponentsSection :base-preview="config.basePreview" /></q-tab-panel>
          <q-tab-panel v-bind="panel('forms')"><h1 id="page-forms" class="gallery-page-title" tabindex="-1">{{ pageLabels.forms }}</h1><FormsSection /></q-tab-panel>
          <q-tab-panel v-bind="panel('apps')"><h1 id="page-apps" class="gallery-page-title" tabindex="-1">{{ pageLabels.apps }}</h1><AppsSection /></q-tab-panel>
          <q-tab-panel v-bind="panel('catalog')"><h1 id="page-catalog" class="gallery-page-title" tabindex="-1">{{ pageLabels.catalog }}</h1><CatalogSection /></q-tab-panel>
          <q-tab-panel v-bind="panel('variants')"><h1 id="page-variants" class="gallery-page-title" tabindex="-1">{{ pageLabels.variants }}</h1><VariantsSection /></q-tab-panel>
          <q-tab-panel v-bind="panel('scenes')"><h1 id="page-scenes" class="gallery-page-title" tabindex="-1">{{ pageLabels.scenes }}</h1><ScenesSection /></q-tab-panel>
          <q-tab-panel v-bind="panel('plugins')"><h1 id="page-plugins" class="gallery-page-title" tabindex="-1">{{ pageLabels.plugins }}</h1><PluginsSection /></q-tab-panel>
          <q-tab-panel v-bind="panel('window')"><h1 id="page-window" class="gallery-page-title" tabindex="-1">{{ pageLabels.window }}</h1><WindowSection /></q-tab-panel>
          <q-tab-panel v-bind="panel('icons')"><h1 id="page-icons" class="gallery-page-title" tabindex="-1">{{ pageLabels.icons }}</h1><IconsSection /></q-tab-panel>
          <q-tab-panel v-bind="panel('fonts')"><h1 id="page-fonts" class="gallery-page-title" tabindex="-1">{{ pageLabels.fonts }}</h1><FontsSection /></q-tab-panel>
        </q-tab-panels>
      </q-page>
    </q-page-container>
    <a v-if="isPreview" class="gallery-preview" href="https://qds.osmova.com/" data-test="ods-preview-banner">
      Alpha preview — v1.0.0-alpha · stable site
    </a>
  </q-layout>
</template>

<style scoped>
/* The shell repaints with the active variant but must never resize with it, so the
   control tokens the shipped rules read are pinned locally to literals. */
.gallery-header,
.gallery-nav {
  --gallery-chrome-font: 'Inter Variable', Inter, system-ui, sans-serif;
  --gallery-title-font: 'Plus Jakarta Sans', 'Inter Variable', Inter, system-ui, sans-serif;
  --ods-button-min-height: 32px;
  --ods-button-size-sm: 32px;
  --ods-button-size-md: 32px;
  --ods-button-size-lg: 32px;
  --ods-button-padding-inline: 0px;
  --ods-button-dense-padding-inline: 0px;
  --ods-button-radius: 6px;
  --ods-radius-control: 6px;
  --ods-control-size-md: 32px;
  --ods-control-letter-spacing: 0;
  --ods-control-text-transform: none;
  --ods-tab-min-height: 34px;
  --ods-row-min-height: 34px;
}

/* Radius never changes size, so glass may show its capsules here. */
.ods-variant-glass .gallery-header,
.ods-variant-glass .gallery-nav {
  --ods-button-radius: 9999px;
}

.ods-variant-zen .gallery-header,
.ods-variant-zen .gallery-nav {
  --ods-button-radius: var(--ods-tab-radius);
}

.ods-variant-glass .gallery-layout:not(.gallery--embedded) {
  background: url('./glass-landscape.webp') center / cover no-repeat fixed;
}

.ods-variant-glass .gallery-page {
  background: var(--ods-surface-1);
}

.ods-variant-glass .gallery-title__sub,
.ods-variant-glass .gallery-nav__header,
.ods-variant-zen .gallery-title__sub,
.ods-variant-zen .gallery-nav__header {
  color: var(--ods-fg-muted);
  opacity: 1;
}

.gallery-page {
  min-height: 0;
  padding: var(--ods-space-md) max(var(--ods-space-md), (100% - 90rem) / 2);
}

/* A compare frame is content only: it keeps a tighter margin than the hosted page. */
.gallery--embedded .gallery-page {
  padding: var(--ods-space-sm);
}

/* Keeps the end of the page clear of the fixed preview link. */
.gallery-page.gallery-page--preview {
  padding-block-end: 5rem;
}

.gallery-header {
  box-shadow: none;
}

.gallery-header :deep(.q-toolbar) {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 0.5rem;
  min-height: 56px;
  padding: 0.25rem 0.75rem;
}

.gallery-burger.gallery-burger.gallery-burger {
  display: none;
  width: 36px;
  min-width: 36px;
  height: 36px;
  min-height: 36px;
}

.gallery-header .gallery-title {
  display: flex;
  flex: 1 1 0;
  align-items: baseline;
  gap: 0.4ch;
  min-width: 0;
  padding: 0;
  overflow: hidden;
  font-family: var(--gallery-title-font);
  font-size: 18px;
  line-height: 1.4;
  letter-spacing: -0.012em;
  white-space: nowrap;
}

.gallery-title__mark {
  font-weight: 640;
  font-variation-settings: 'wght' 640;
}

.gallery-title__sub {
  font-weight: 420;
  font-variation-settings: 'wght' 420;
  opacity: 0.62;
}

.gallery-controls,
.gallery-links {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: flex-end;
  gap: 0.25rem;
  min-width: 0;
}

.gallery-switcher.gallery-switcher.gallery-switcher {
  flex: 0 0 auto;
  width: 8rem;
  height: 32px;
  min-height: 32px;
  padding-inline: 0.625rem 0.5rem;
  border: 0;
  border-radius: var(--ods-button-radius);
  font-family: var(--gallery-chrome-font);
  font-size: 12px;
  font-weight: 500;
}

.gallery-switcher :deep(.q-btn__content) {
  flex-wrap: nowrap;
  justify-content: flex-start;
  gap: 0.375rem;
  width: 100%;
}

.gallery-switcher__label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-align: start;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gallery-switcher__caret {
  flex: 0 0 auto;
  opacity: 0.72;
}

.gallery-variant-menu {
  width: 20rem;
  max-width: calc(100vw - 2rem);
}

.gallery-link.gallery-link.gallery-link {
  height: 32px;
  min-height: 32px;
  padding-inline: 0.5rem;
  border: 0;
  font-family: var(--gallery-chrome-font);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
  text-transform: none;
}

.gallery-link :deep(.q-btn__content) {
  flex-wrap: nowrap;
  gap: 0.3rem;
}

.gallery-theme.gallery-theme.gallery-theme {
  width: 36px;
  min-width: 36px;
  height: 36px;
  min-height: 36px;
  border: 0;
}

@media (prefers-contrast: more), (forced-colors: active) {
  .ods-variant-glass .gallery-header :deep(.q-btn) {
    outline: 1px solid var(--_ods-glass-forced-button, var(--_ods-glass-control-edge));
    outline-offset: -1px;
  }

  .ods-variant-glass .gallery-header :deep(.q-btn:focus-visible) {
    outline: var(--ods-focus-ring-width) solid var(--ods-stroke-focus);
    outline-offset: -2px;
  }
}

.gallery-palette-slot {
  padding: 0.5rem;
}

.gallery-palette {
  width: 11rem;
}

.gallery-nav {
  padding-block: 0.25rem 0.75rem;
  font-family: var(--gallery-chrome-font);
  color: var(--ods-text);
}

.gallery-nav.gallery-nav.gallery-nav {
  padding: 0.25rem 0 0.75rem;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.gallery-nav.gallery-nav.gallery-nav :deep(.q-tabs__content) {
  align-items: stretch;
  padding: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.gallery-nav__header {
  padding: 0.85rem 1rem 0.3rem;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  line-height: 1.4;
  opacity: 0.56;
}

.gallery-nav.gallery-nav.gallery-nav :deep(.q-tab) {
  justify-content: flex-start;
  height: 34px;
  min-height: 34px;
  font-family: var(--gallery-chrome-font);
  margin-inline: 0.5rem;
  padding: 0 0.625rem;
  border-radius: var(--ods-button-radius);
  font-size: 13px;
  font-weight: 450;
  letter-spacing: 0;
  text-transform: none;
}

.gallery-nav :deep(.q-tab__content) {
  min-width: 0;
}

.gallery-nav__item {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-width: 0;
}

.gallery-nav__icon {
  flex: none;
  width: 1.125rem;
  height: 1.125rem;
  opacity: 0.72;
}

.gallery-nav :deep(.q-tab--active) .gallery-nav__icon {
  opacity: 1;
}

.gallery-nav.gallery-nav.gallery-nav :deep(.q-tab--active) {
  background: color-mix(in srgb, var(--ods-color-primary) 12%, transparent);
  /* A light-on-light primary (term amber) is unreadable as a label; the tint carries the accent. */
  color: var(--ods-fg-strong);
  font-weight: 560;
}

.ods-variant-default .gallery-nav.gallery-nav.gallery-nav :deep(.q-tab--active) {
  background: var(--ods-state-selected);
}

.ods-variant-zen .gallery-nav.gallery-nav.gallery-nav :deep(.q-tab--active) {
  background: var(--ods-bg-card);
}

.ods-variant-default .gallery-nav :deep(.q-tab--active .q-tab__indicator) {
  width: 3px;
  inset-block: calc(50% - 0.5rem);
  color: var(--ods-tab-active-rail);
}

.ods-variant-glass .gallery-nav.gallery-nav.gallery-nav :deep(.q-tab--active) {
  background: var(--_ods-glass-selection-fill);
  color: var(--_ods-glass-selection-label);
  font-weight: var(--ods-font-weight-semibold);
}

.gallery-panels > :deep(.q-panel > .q-tab-panel) {
  padding: 0;
}

/* The panels clip at their edge, so soft shadows need the page gutter inside it. */
.ods-variant-zen .gallery-layout {
  --gallery-gutter: var(--ods-space-md);
}

.ods-variant-zen .gallery-layout.gallery--embedded {
  --gallery-gutter: var(--ods-space-sm);
}

.ods-variant-zen .gallery-panels {
  margin: calc(-1 * var(--gallery-gutter));
}

.ods-variant-zen .gallery-panels > :deep(.q-panel > .q-tab-panel) {
  padding: var(--gallery-gutter);
}

@media (max-width: 1023px) {
  .gallery-burger.gallery-burger.gallery-burger {
    display: inline-flex;
  }
}

@media (max-width: 1200px) {
  .gallery-link__label {
    display: none;
  }

  .gallery-link {
    padding-inline: 0.4rem;
  }
}

@media (max-width: 920px) {
  .gallery-header .gallery-title {
    font-size: 16px;
  }
}

@media (max-width: 599px) {
  .gallery-title__sub {
    display: none;
  }
}

@media (max-width: 400px) {
  .gallery-header :deep(.q-toolbar) {
    gap: 0.25rem;
  }

  .gallery-switcher.gallery-switcher.gallery-switcher {
    width: 6rem;
  }

  .gallery-switcher__caret {
    display: none;
  }
}

@media (pointer: coarse) {
  .gallery-burger.gallery-burger.gallery-burger,
  .gallery-theme.gallery-theme.gallery-theme,
  .gallery-link.gallery-link.gallery-link {
    min-width: 40px;
    height: 40px;
    min-height: 40px;
  }

  .gallery-switcher.gallery-switcher.gallery-switcher {
    height: 40px;
    min-height: 40px;
  }
}
</style>
