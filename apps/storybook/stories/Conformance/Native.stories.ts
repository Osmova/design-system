import type { Meta } from '@storybook/vue3-vite'
import NativeConformance from '../../../gallery/src/conformance/NativeConformance.vue'
import { section } from '../section'

export default {
  title: 'Conformance/Native',
  tags: ['autodocs'],
  parameters: { docs: { description: { component: 'Native Quasar anatomy, overlays and local light/dark schemes with no gallery wrapper.' } } },
} satisfies Meta

export const AllNative = section(NativeConformance)
