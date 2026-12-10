import type { GalleryTab } from './gallery-url'

export interface Adapter {
  tab: GalleryTab
  name: string
  status: 'available' | 'planned'
  summary: string
}

export const adapters: Adapter[] = [
  {
    tab: 'quasar',
    name: 'Quasar',
    status: 'available',
    summary: 'Restyles Quasar 2’s own components with the design tokens, in every variant.',
  },
  {
    tab: 'tailwind',
    name: 'Tailwind v4',
    status: 'planned',
    summary: 'The design tokens as a Tailwind v4 theme.',
  },
  {
    tab: 'daisyui',
    name: 'daisyUI',
    status: 'planned',
    summary: 'A daisyUI theme built from the design tokens, with styling for daisyUI’s own classes.',
  },
  {
    tab: 'nuxt-ui',
    name: 'Nuxt UI',
    status: 'planned',
    summary: 'The design tokens mapped to Nuxt UI’s theme, with styling through its own configuration.',
  },
]
