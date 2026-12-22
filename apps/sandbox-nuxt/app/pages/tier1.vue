<script setup lang="ts">
// Tier 1 harness page: one section per base component (data-t1), stable ids for every case.
const text = ref('')
const notes = ref('')
const choice = ref('Two')
const radio = ref('a')
const on = ref(true)
const off = ref(false)
const checked = ref(true)
const unchecked = ref(false)
const items = ['One', 'Two', 'Three']
const menu = [[{ label: 'Profile' }, { label: 'Settings' }, { label: 'Locked', disabled: true }], [{ label: 'Sign out', color: 'error' as const }]]
const tabs = [{ label: 'First', content: 'First panel' }, { label: 'Second', content: 'Second panel' }]
</script>

<template>
  <main id="t1" class="grid gap-6 p-4">
    <section data-t1="button" class="flex flex-wrap items-center gap-2">
      <UButton id="t1-button" label="Primary" />
      <UButton id="t1-button-sm" size="sm">Small</UButton>
      <UButton id="t1-button-lg" size="lg">Large</UButton>
      <UButton id="t1-button-neutral" color="neutral">Neutral</UButton>
      <UButton id="t1-button-outline" variant="outline">Outline</UButton>
      <UButton id="t1-button-soft" variant="soft">Soft</UButton>
      <UButton id="t1-button-ghost" variant="ghost">Ghost</UButton>
      <UButton id="t1-button-neutral-outline" color="neutral" variant="outline">Neutral outline</UButton>
      <UButton id="t1-button-neutral-ghost" color="neutral" variant="ghost">Neutral ghost</UButton>
      <UButton id="t1-button-disabled" disabled>Disabled</UButton>
    </section>
    <section data-t1="spinner" class="flex gap-2">
      <UButton id="t1-spinner" loading>Loading</UButton>
    </section>
    <section data-t1="field" class="grid max-w-sm gap-3">
      <UFormField id="t1-field" label="Name" description="As on your card" help="Shown on invoices" required>
        <UInput id="t1-field-control" v-model="text" placeholder="Ada Lovelace" />
      </UFormField>
      <UFormField id="t1-field-invalid" label="Email" error="Enter an email address">
        <UInput id="t1-field-invalid-control" placeholder="ada@example.com" />
      </UFormField>
    </section>
    <section data-t1="input" class="grid max-w-sm gap-3">
      <UInput id="t1-input" v-model="text" placeholder="Text input" />
      <UInput id="t1-input-disabled" placeholder="Disabled" disabled />
      <UInput id="t1-input-readonly" model-value="Read only" readonly />
      <UTextarea id="t1-textarea" v-model="notes" placeholder="Notes" />
      <UTextarea id="t1-textarea-disabled" placeholder="Disabled" disabled />
      <UTextarea id="t1-textarea-readonly" model-value="Read only" readonly />
    </section>
    <section data-t1="select" class="grid max-w-sm gap-3">
      <USelect id="t1-select" v-model="choice" :items="items" class="w-48" />
      <USelect id="t1-select-disabled" v-model="choice" :items="items" class="w-48" disabled />
      <UFormField id="t1-select-field" label="Plan" error="Choose a plan">
        <USelect id="t1-select-invalid" :items="items" placeholder="Choose" class="w-48" />
      </UFormField>
    </section>
    <section data-t1="checkbox" class="flex flex-wrap items-center gap-6">
      <UCheckbox id="t1-checkbox" v-model="unchecked" label="Unchecked" />
      <UCheckbox id="t1-checkbox-on" v-model="checked" label="Checked" />
      <UCheckbox id="t1-checkbox-disabled" label="Disabled" disabled />
    </section>
    <section data-t1="radio" class="flex flex-wrap items-center gap-6">
      <URadioGroup id="t1-radio" v-model="radio" :items="[{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }]" />
      <URadioGroup id="t1-radio-disabled" model-value="a" :items="[{ label: 'C', value: 'a' }]" disabled />
    </section>
    <section data-t1="switch" class="flex flex-wrap items-center gap-6">
      <USwitch id="t1-switch" v-model="off" label="Off" />
      <USwitch id="t1-switch-on" v-model="on" label="On" />
      <USwitch id="t1-switch-disabled" label="Disabled" disabled />
    </section>
    <section data-t1="card">
      <UCard id="t1-card" class="max-w-sm">
        <template #header>Card title</template>
        Card body
        <template #footer><UButton size="sm">Action</UButton></template>
      </UCard>
    </section>
    <section data-t1="badge" class="flex flex-wrap items-center gap-2">
      <UBadge id="t1-badge">Primary</UBadge>
      <UBadge id="t1-badge-neutral" color="neutral" variant="outline">Neutral</UBadge>
      <UBadge id="t1-badge-soft" variant="soft">Soft</UBadge>
    </section>
    <section data-t1="avatar" class="flex items-center gap-2">
      <UAvatar id="t1-avatar" alt="Ada Lovelace" />
      <UAvatar id="t1-avatar-lg" alt="Grace Hopper" size="lg" />
    </section>
    <section data-t1="separator" class="grid max-w-sm gap-3">
      <USeparator id="t1-separator" />
      <USeparator id="t1-separator-label" label="or" />
    </section>
    <section data-t1="alert" class="grid max-w-md gap-2">
      <UAlert id="t1-alert" title="Heads up" description="Something to know" />
      <UAlert id="t1-alert-error" color="error" variant="subtle" title="Error" description="Something failed" />
    </section>
    <section data-t1="progress" class="grid max-w-sm gap-3">
      <UProgress id="t1-progress" :model-value="40" />
    </section>
    <section data-t1="tooltip" class="flex gap-2">
      <UTooltip text="Tooltip text"><UButton id="t1-tooltip-trigger" color="neutral" variant="outline">Tooltip</UButton></UTooltip>
    </section>
    <section data-t1="menu" class="flex gap-2">
      <UDropdownMenu :items="menu"><UButton id="t1-menu-trigger" color="neutral" variant="outline">Menu</UButton></UDropdownMenu>
    </section>
    <section data-t1="dialog" class="flex gap-2">
      <UModal title="Dialog title" description="Dialog description">
        <UButton id="t1-dialog-trigger" color="neutral" variant="outline">Dialog</UButton>
        <template #body>Dialog body</template>
        <template #footer><UButton id="t1-dialog-action">Confirm</UButton></template>
      </UModal>
    </section>
    <section data-t1="tabs">
      <UTabs id="t1-tabs" :items="tabs" class="max-w-sm" />
    </section>
  </main>
</template>
