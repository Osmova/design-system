<script setup lang="ts">
import { useDesignSystem } from '@osmova/design-system/vue'

const props = defineProps<{ name: string, delay: number }>()
await new Promise((resolve) => setTimeout(resolve, props.delay))
// Called after an await: <script setup> restores the instance.
const ds = useDesignSystem()
</script>

<template>
  <div :data-async="name" :class="ds.isDark.value ? 'is-dark' : 'is-light'">
    <ThemeProbe :name="`${name}-child`" />
  </div>
</template>
