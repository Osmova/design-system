<script setup lang="ts">
// Focus gate only: parts outside Tier 1, kept off /tier1 so its inventory stays Tier 1.
const items = ['One', 'Two', 'Three']
const choice = ref('Two')
const entries = items.map((label) => ({ label }))
const groups = [{ id: 'all', items: entries }]
const menu = [{ label: 'Plain' }, { label: 'Disabled', disabled: true }, { label: 'More', children: [{ label: 'Child' }] }, { label: 'Last' }]
</script>

<template>
  <main class="flex flex-col items-start gap-4 p-4">
    <USelectMenu id="focus-select-menu" v-model="choice" :items="items" class="w-48" />
    <USelectMenu id="focus-select-plain" v-model="choice" :items="items" :search-input="false" class="w-48" />
    <UInputMenu id="focus-input-menu" :items="items" class="w-48" />
    <UDropdownMenu :items="menu">
      <UButton id="focus-menu-trigger" label="Menu" />
    </UDropdownMenu>
    <UListbox id="focus-listbox" :items="entries" value-key="label" default-value="Two" class="w-48" />
    <UCommandPalette id="focus-palette" :groups="groups" :autofocus="false" close class="w-72" />
    <UFormField id="focus-pin-invalid" label="Pin" error="Wrong code">
      <UPinInput />
    </UFormField>
    <UFormField id="focus-radio-invalid" label="Radio" error="Pick one">
      <URadioGroup :items="items" />
    </UFormField>
  </main>
</template>
