<script setup lang="ts">
import { inject } from 'vue'
import type { GalleryTab } from '../gallery-url'
import { SITE_NAVIGATION } from '../site-nav'

defineProps<{ to: GalleryTab, label: string, look?: 'flat' | 'outline' }>()
const navigation = inject(SITE_NAVIGATION)!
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
    @click.prevent="navigation.go(to)"
  />
  <a v-else :href="navigation.href(to)" @click.prevent="navigation.go(to)">{{ label }}</a>
</template>
