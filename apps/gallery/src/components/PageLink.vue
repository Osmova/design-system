<script setup lang="ts">
import { inject } from 'vue'
import type { GalleryTab } from '../gallery-url'
import { SITE_NAVIGATION } from '../site-nav'

const props = defineProps<{ to: GalleryTab, label: string, look?: 'flat' | 'outline' }>()
const navigation = inject(SITE_NAVIGATION)!

// Modified clicks (new tab, new window) stay with the browser.
function onClick(evt: Event) {
  const event = evt as MouseEvent
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  navigation.go(props.to)
}
</script>

<template>
  <q-btn
    v-if="look"
    :flat="look === 'flat'"
    :outline="look === 'outline'"
    no-caps
    type="a"
    :href="navigation.href(to)"
    :label="label"
    @click="onClick"
  />
  <a v-else :href="navigation.href(to)" @click="onClick">{{ label }}</a>
</template>
