<script setup lang="ts">
// Focus gate only: menu parts outside Tier 1, kept off /tier1 so its inventory stays Tier 1.
const items = ['One', 'Two', 'Three']
const choice = ref('Two')
</script>

<template>
  <main class="p-4">
    <USelectMenu id="focus-select-menu" v-model="choice" :items="items" class="w-48" />
  </main>
</template>
