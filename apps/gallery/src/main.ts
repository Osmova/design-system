import { createApp, watchEffect } from 'vue'
import { BottomSheet, Dialog, Loading, LoadingBar, Notify, Quasar } from 'quasar'

// Keep native → ODS → extension ordering indivisible across MPA shared chunks.
import './adoption-default.scss'

// 3. Gallery-only demo helpers (NOT part of the published design-system package).
import './fonts/plus-jakarta-sans.css'
import './gallery.css'

// 4. Optional design-system fonts (drive --ods-font-family* faces).
import '@osmova/quasar-design-system/fonts/default.css'
import '@osmova/quasar-design-system/fonts/open-sans.css'
import '@osmova/quasar-design-system/fonts/selawik.css'
import '@osmova/quasar-design-system/fonts/zen.css'
import '@osmova/quasar-design-system/fonts/ink.css'
import '@osmova/quasar-design-system/fonts/shadcn.css'

import {
  configureDesignSystem,
  odsIconSet,
  odsInkIconSet,
  odsLucideIconSet,
  odsZenIconSet,
} from '@osmova/quasar-design-system'

import App from './App.vue'
import { parseGalleryHash } from './gallery-url'

// Every hash parameter configures the controller before mount so the first paint is already themed.
const initial = parseGalleryHash(window.location.hash)
const { basePreview } = initial

const app = createApp(App)

app.use(Quasar, {
  plugins: { BottomSheet, Dialog, Loading, LoadingBar, Notify },
  config: {
    loadingBar: {
      color: 'primary',
      size: '4px',
      skipHijack: true,
    },
  },
  iconSet: odsIconSet,
})

// Initialize the runtime theme controller exactly as an external app would.
// `persist: false` keeps the visual gate deterministic (no localStorage carry-over
// of mode/variant between matrix cells).
const ds = configureDesignSystem(app, {
  mode: initial.mode ?? 'system',
  variant: initial.variant,
  inkColor: initial.ink,
  shadcnBaseColor: initial.palette,
  iconSets: { shadcn: odsLucideIconSet, ink: odsInkIconSet, zen: odsZenIconSet },
  persist: false,
  target: basePreview ? null : undefined,
})

if (basePreview) {
  document.body.classList.add('ods-ui')
  watchEffect(() => {
    const mode = ds.resolvedMode.value
    document.body.classList.toggle('ods-theme-light', mode === 'light')
    document.body.classList.toggle('ods-theme-dark', mode === 'dark')
    document.body.dataset.odsMode = ds.mode.value
    document.body.dataset.odsResolved = mode
  })
}

// Expose the controller so the Playwright visual gate can drive mode/variant
// directly (same API an external app uses), instead of clicking switchers.
;(window as unknown as { __odsGallery?: typeof ds }).__odsGallery = ds

app.mount('#app')
