<template>
  <main id="skin" class="grid gap-4 p-4">
    <div class="flex flex-wrap items-center gap-2">
      <UButton id="skin-sm" size="sm">Small</UButton>
      <UButton id="skin-md">Medium</UButton>
      <UButton id="skin-lg" size="lg">Large</UButton>
      <UButton id="skin-neutral" color="neutral">Neutral</UButton>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <!-- Consumer overrides: unprefixed on variable-first slots, prefixed on prefixed ones. -->
      <UButton id="override-class" class="h-6 px-1 bg-[#123456]">Class</UButton>
      <UButton id="override-ui" :ui="{ base: 'h-7 px-2' }">ui prop</UButton>
      <UButton id="override-shadow" class="shadow-none">Unprefixed shadow</UButton>
      <UButton id="override-shadow-prefixed" class="ods-default:shadow-none">Prefixed shadow</UButton>
      <UButton id="merge-size" :ui="{ base: 'text-ods-caption' }">Size next to colour</UButton>
      <UButton id="merge-colour" :ui="{ base: 'text-ods-caption text-ods-text-strong' }">Size and colour</UButton>
    </div>
    <div class="grid max-w-sm gap-2">
      <UInput id="skin-input" placeholder="Skinned input" />
      <UInput id="override-input" class="w-full" :ui="{ base: 'h-12 rounded-none' }" placeholder="Override" />
    </div>
  </main>
</template>
