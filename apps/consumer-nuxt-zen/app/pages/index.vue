<script setup lang="ts">
import { useDesignSystem } from '@osmova/design-system/vue'

const ds = useDesignSystem()
const modes = ['light', 'dark', 'system'] as const
const name = ref('')
const items = ['One', 'Two']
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
    <section id="controls" class="grid gap-3">
      <UTextarea id="textarea" aria-label="Notes" />
      <USelect id="select" :items="items" placeholder="Pick one" />
      <USelectMenu id="select-menu" :items="items" placeholder="Pick one" />
      <UInputMenu id="input-menu" :items="items" aria-label="Search" />
      <div id="input-menu-multiple"><UInputMenu multiple :items="items" :default-value="['One']" aria-label="Several" /></div>
      <UInputNumber id="input-number" aria-label="Amount" />
      <UInputTags class="tags" :default-value="['One']" aria-label="Tags" />
      <div id="date">
        <UInputDate aria-label="Date">
          <template #trailing><UButton id="date-button" size="xs" color="neutral" variant="outline">Pick</UButton></template>
        </UInputDate>
      </div>
      <div id="time"><UInputTime aria-label="Time" /></div>
      <div id="pin"><UPinInput aria-label="Code" /></div>
      <USelectMenu id="select-menu-badge" :items="items" aria-label="Status">
        <UBadge id="badge-in-select-menu" color="neutral" variant="outline">New</UBadge>
      </USelectMenu>
      <USelect id="select-badge" :items="items" aria-label="Status">
        <UBadge id="badge-in-select" color="neutral" variant="outline">New</UBadge>
      </USelect>
      <div style="--ui-border-accented: rgb(255, 0, 0)">
        <UInput id="in-container" aria-label="In a container" />
        <UInput id="ui-base" aria-label="With ui.base" :ui="{ base: '[--ui-border-accented:rgb(255,0,0)]' }" />
      </div>
      <UCheckbox id="checkbox" label="Unchecked" />
      <URadioGroup id="radio" :items="items" legend="Choice" />
      <USwitch id="switch" label="Off" />
      <USwitch id="switch-on" label="On" :default-value="true" />
      <UProgress id="progress" :model-value="40" />
      <p><span id="muted" class="text-muted">Muted</span> <span id="dimmed" class="text-dimmed">Dimmed</span></p>
    </section>
  </main>
</template>
