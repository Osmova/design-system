import type { StoryObj } from '@storybook/vue3-vite'
import type { Component } from 'vue'
import CatalogSection from '../../gallery/src/sections/CatalogSection.vue'
import { section } from './section'

// Importing the catalog section once brings its shared layout styles for the catalog sub-sections.
void CatalogSection

export const catalogOverview = (component: Component): StoryObj => section(component)
