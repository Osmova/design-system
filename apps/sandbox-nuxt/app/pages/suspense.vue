<script setup lang="ts">
// A top-level await makes the page itself async under Nuxt's root <Suspense>.
await new Promise((resolve) => setTimeout(resolve, 50))
</script>

<template>
  <main id="suspense" class="grid gap-2 p-4">
    <ThemeProbe name="page" />
    <AsyncProbe name="root" :delay="100" />
    <Suspense>
      <AsyncProbe name="nested" :delay="400" />
    </Suspense>
  </main>
</template>
