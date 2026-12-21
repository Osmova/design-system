<script setup lang="ts">
import { useDesignSystem } from '@osmova/design-system/vue'

const ds = useDesignSystem()
const modes = ['light', 'dark', 'system'] as const
const name = ref('')
</script>

<template>
  <main class="grid gap-4 p-6 max-w-md">
    <nav class="flex gap-2" aria-label="Colour mode">
      <UButton v-for="m in modes" :id="`m-${m}`" :key="m" size="xs" color="neutral" variant="outline"
        :aria-pressed="ds.mode.value === m" @click="ds.set({ mode: m })">{{ m }}</UButton>
      <output id="state" :data-variant="ds.variant.value" :data-scheme="ds.scheme.value">{{ ds.variant.value }}/{{ ds.scheme.value }}</output>
    </nav>
    <UCard id="card">
      <template #header>Zen card</template>
      <UInput id="input" v-model="name" placeholder="Your name" />
      <template #footer><UButton id="button">Save</UButton></template>
    </UCard>
  </main>
</template>
