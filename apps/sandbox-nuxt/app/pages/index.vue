<script setup lang="ts">
const choice = ref('Two')
const radio = ref('a')
const checked = ref(true)
const on = ref(true)
const text = ref('')
const menu = [[{ label: 'Profile' }, { label: 'Settings' }], [{ label: 'Sign out', color: 'error' as const }]]
const tabs = [{ label: 'First', content: 'First panel' }, { label: 'Second', content: 'Second panel' }]
const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'] as const
</script>

<template>
  <main id="tier1" class="grid gap-6 p-4">
    <section data-tier1="button" class="flex flex-wrap gap-2">
      <UButton v-for="c in colors" :id="`btn-${c}`" :key="c" :color="c">{{ c }}</UButton>
      <UButton id="btn-outline" variant="outline">Outline</UButton>
      <UButton id="btn-soft" variant="soft">Soft</UButton>
      <UButton id="btn-ghost" variant="ghost">Ghost</UButton>
      <UButton id="btn-link" variant="link">Link</UButton>
      <UButton id="btn-sm" size="sm">Small</UButton>
      <UButton id="btn-lg" size="lg">Large</UButton>
      <UButton id="btn-disabled" disabled>Disabled</UButton>
    </section>
    <section data-tier1="spinner"><UButton id="btn-loading" loading>Loading</UButton></section>
    <section data-tier1="field" class="grid gap-3 max-w-sm">
      <UFormField id="field" label="Name" description="As on your card" required>
        <UInput id="input" v-model="text" placeholder="Ada Lovelace" />
      </UFormField>
      <UFormField label="Invalid" error="Required"><UInput id="input-invalid" /></UFormField>
      <UFormField label="Notes"><UTextarea id="textarea" placeholder="Notes" /></UFormField>
      <UFormField label="Choice"><USelect id="select" v-model="choice" :items="['One', 'Two', 'Three']" class="w-48" /></UFormField>
    </section>
    <section data-tier1="choice" class="flex flex-wrap items-center gap-6">
      <UCheckbox id="checkbox" v-model="checked" label="Checkbox" />
      <URadioGroup id="radio" v-model="radio" :items="[{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }]" />
      <USwitch id="switch" v-model="on" label="Switch" />
    </section>
    <section data-tier1="card">
      <UCard id="card" class="max-w-sm">
        <template #header>Card title</template>
        Card body
        <template #footer><UButton size="sm">Action</UButton></template>
      </UCard>
    </section>
    <section data-tier1="badge" class="flex flex-wrap items-center gap-2">
      <UBadge v-for="c in colors" :id="`badge-${c}`" :key="c" :color="c">{{ c }}</UBadge>
      <UAvatar id="avatar" alt="Ada Lovelace" />
    </section>
    <section data-tier1="separator"><USeparator id="separator" label="or" /></section>
    <section data-tier1="alert" class="grid gap-2 max-w-md">
      <UAlert id="alert" title="Heads up" description="Theme-level alert" />
      <UAlert id="alert-error" color="error" variant="subtle" title="Error" />
    </section>
    <section data-tier1="progress" class="max-w-sm"><UProgress id="progress" :model-value="40" /></section>
    <section data-tier1="overlay" class="flex flex-wrap gap-2">
      <UTooltip text="Tooltip text"><UButton id="tooltip-trigger" color="neutral" variant="outline">Tooltip</UButton></UTooltip>
      <UDropdownMenu :items="menu"><UButton id="menu-trigger" color="neutral" variant="outline">Menu</UButton></UDropdownMenu>
      <UModal title="Dialog" description="Theme-level dialog">
        <UButton id="modal-trigger" color="neutral" variant="outline">Dialog</UButton>
        <template #body>Dialog body</template>
      </UModal>
    </section>
    <section data-tier1="tabs"><UTabs id="tabs" :items="tabs" class="max-w-sm" /></section>
  </main>
</template>
