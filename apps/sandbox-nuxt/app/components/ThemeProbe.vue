<script setup lang="ts">
import { useDesignSystem } from '@osmova/design-system/vue'

defineProps<{ name: string }>()
const ds = useDesignSystem()
</script>

<template>
  <UBadge :data-probe="name" :data-variant="ds.variant.value" :data-scheme="ds.scheme.value"
    :color="ds.isDark.value ? 'neutral' : 'primary'">{{ name }}: {{ ds.variant.value }}/{{ ds.scheme.value }}</UBadge>
</template>
