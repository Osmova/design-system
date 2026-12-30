<script setup lang="ts">
const sizes = { xs: 12, sm: 14, md: 16, lg: 18, xl: 20 } as const
const states = ['unchecked', 'checked', 'mixed', 'invalid', 'disabled'] as const
const ready = ref(false)
onMounted(() => { ready.value = true })
</script>

<template>
  <main id="checkbox-board" :data-ready="ready" class="grid w-fit gap-4 p-8">
    <h1 class="text-xl font-semibold">Checkboxes</h1>
    <div v-for="(width, size) in sizes" :key="size" :data-size="size" class="grid grid-cols-[7rem_repeat(5,5rem)] items-center gap-x-3 gap-y-2">
      <h2 class="font-semibold">{{ size }} · {{ width }} px</h2>
      <span v-for="state in states" :key="state" class="text-sm capitalize">{{ state }}</span>
      <span>Nuxt UI</span>
      <div v-for="state in states" :key="state" :data-component="state" class="flex h-7 items-center">
        <UCheckbox :size="size" :aria-label="`Nuxt ${state} ${size}`" :aria-invalid="state === 'invalid' || undefined" :disabled="state === 'disabled'" :default-value="state === 'mixed' ? 'indeterminate' : ['checked', 'disabled'].includes(state)" />
      </div>
      <span>Native</span>
      <div v-for="state in states" :key="state" :data-native="state" class="flex h-7 items-center">
        <input
          type="checkbox" class="ods-native-checkbox" :style="{ width: `${width}px`, height: `${width}px` }"
          :aria-label="`Native ${state} ${size}`" :aria-invalid="state === 'invalid' || undefined" :disabled="state === 'disabled'"
          :checked="['checked', 'disabled'].includes(state)" :indeterminate.prop="state === 'mixed'"
        >
      </div>
    </div>
    <label class="flex items-center gap-3"><input type="checkbox" checked> Browser default</label>
    <label class="flex items-center gap-3"><input type="checkbox" checked class="ods-native-checkbox size-6"> Native · 24 px</label>
  </main>
</template>
