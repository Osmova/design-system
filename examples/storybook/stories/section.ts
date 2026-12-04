import type { StoryObj } from '@storybook/vue3-vite'
import { h, type Component } from 'vue'

// One story renders one existing gallery component: the gallery stays the single demo source.
export function section(component: Component, extra: Partial<StoryObj> = {}): StoryObj {
  return { render: () => ({ render: () => h(component) }), ...extra }
}
