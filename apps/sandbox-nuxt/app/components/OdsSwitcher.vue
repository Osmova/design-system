<script setup lang="ts">
import { VARIANTS } from '@osmova/design-system'
import { useDesignSystem } from '@osmova/design-system/vue'

const ds = useDesignSystem()
const modes = ['light', 'dark', 'system'] as const
</script>

<template>
  <nav id="switcher" class="flex flex-wrap gap-2 p-4" aria-label="Theme">
    <UButton v-for="v in VARIANTS" :id="`v-${v}`" :key="v" size="xs" color="neutral" variant="outline"
      :aria-pressed="ds.variant.value === v" @click="ds.set({ variant: v })">{{ v }}</UButton>
    <UButton v-for="m in modes" :id="`m-${m}`" :key="m" size="xs" color="neutral" variant="outline"
      :aria-pressed="ds.mode.value === m" @click="ds.set({ mode: m })">{{ m }}</UButton>
    <output id="state" :data-variant="ds.variant.value" :data-scheme="ds.scheme.value">{{ ds.variant.value }}/{{ ds.scheme.value }}</output>
  </nav>
</template>
