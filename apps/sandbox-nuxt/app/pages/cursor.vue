<script setup lang="ts">
// Cursor gate only: every kind of action, with its disabled and read-only forms.

const items = ['One', { label: 'Two', value: 'Two', disabled: true }]
const entries = [{ label: 'One' }, { label: 'Two', disabled: true }]
const tabs = [{ label: 'One', content: 'First' }, { label: 'Two', content: 'Second', disabled: true }]
const menu = [
  { label: 'Title', type: 'label' as const },
  { label: 'Plain' },
  { label: 'Check', type: 'checkbox' as const },
  { label: 'Link', to: '/blank.html' },
  { label: 'More', children: [{ label: 'Child' }] },
  { label: 'Off', disabled: true },
]
const links = [{ label: 'Group', children: [{ label: 'Child', to: '/blank.html' }] }, { label: 'Action' }, { label: 'Off', disabled: true }]
const tree = [{ label: 'Folder', children: [{ label: 'File' }] }, { label: 'Off', disabled: true }]
const rows = [{ name: 'Ada' }]
const day = (n: number) => (date: { day: number }) => date.day === n
</script>

<template>
  <main class="flex flex-col items-start gap-4 p-4">
    <UButton id="c-button" label="Button" icon="i-lucide-x" />
    <UButton id="c-button-disabled" label="Button" disabled />
    <UButton id="c-button-loading" label="Button" loading />
    <UButton id="c-button-link" label="Link" to="/blank.html" />
    <UButton id="c-button-link-disabled" label="Link" to="/blank.html" disabled />
    <UButton id="c-button-class" label="Help" class="cursor-help" />
    <UButton id="c-button-grab" label="Drag" class="cursor-grab" />
    <button id="c-plain-aria" type="button" aria-disabled="true">Plain</button>
    <details><summary id="c-summary">Summary</summary>Text</details>
    <UCard id="c-card">Card</UCard>
    <UCard id="c-card-button" as="button">Card</UCard>
    <UAlert id="c-alert" title="Alert" close />
    <UBadge id="c-badge" label="Badge" />
    <UPagination id="c-pagination" :total="50" :items-per-page="10" />

    <div id="c-checkbox"><UCheckbox label="Label" description="Text" /></div>
    <div id="c-checkbox-disabled"><UCheckbox label="Label" disabled /></div>
    <div id="c-checkbox-card"><UCheckbox variant="card" label="Label" /></div>
    <div id="c-checkbox-card-disabled"><UCheckbox variant="card" label="Label" disabled /></div>
    <div id="c-radio"><URadioGroup :items="items" /></div>
    <div id="c-radio-card"><URadioGroup variant="card" :items="items" /></div>
    <div id="c-switch"><USwitch label="Label" /></div>
    <div id="c-switch-disabled"><USwitch label="Label" disabled /></div>
    <UFormField id="c-field" label="Field"><UInput /></UFormField>
    <div id="c-toggle"><UToggleGroup :items="[{ label: 'One', value: 'One' }, { label: 'Two', value: 'Two', disabled: true }]" /></div>

    <UTabs id="c-tabs" :items="tabs" class="w-72" />
    <UAccordion id="c-accordion" :items="tabs" class="w-72" />
    <UStepper id="c-stepper" :items="[{ title: 'One' }, { title: 'Two' }, { title: 'Three' }]" class="w-72" />
    <div id="c-tool"><UChatTool text="Tool" class="w-72" /></div>
    <UNavigationMenu id="c-navigation" :items="links" />
    <UNavigationMenu id="c-navigation-vertical" orientation="vertical" :items="links" class="w-48" />
    <UTree id="c-tree" :items="tree" class="w-48" />

    <UCalendar id="c-calendar" :is-date-disabled="day(15)" :is-date-unavailable="day(16)" />
    <UCalendar id="c-calendar-readonly" readonly />
    <USlider id="c-slider" :default-value="50" class="w-48" />
    <USlider id="c-slider-disabled" :default-value="50" disabled class="w-48" />
    <div id="c-rating"><UInputRating :default-value="2" /></div>
    <div id="c-rating-readonly"><UInputRating :default-value="2" readonly /></div>
    <div id="c-file"><UFileUpload label="Drop files" class="w-72" /></div>
    <div id="c-file-static"><UFileUpload label="Drop files" :interactive="false" class="w-72" /></div>
    <div id="c-file-disabled"><UFileUpload label="Drop files" disabled class="w-72" /></div>

    <!-- Disabled as a whole: no part of these may show a hand. -->
    <div id="c-off" class="flex flex-col gap-4">
      <UListbox disabled :items="entries" class="w-48" />
      <URadioGroup disabled :items="items" />
      <URadioGroup disabled variant="card" :items="items" />
      <UCheckboxGroup disabled :items="items" />
      <UToggleGroup disabled :items="[{ label: 'One', value: 'One' }]" />
      <UTree disabled :items="tree" class="w-48" />
      <UAccordion disabled :items="tabs" class="w-72" />
      <UPagination disabled :total="50" :items-per-page="10" />
      <UCalendar disabled />
      <UInputRating disabled :default-value="2" />
      <UInputTags disabled :default-value="['One']" class="w-48" />
      <UInputMenu disabled :items="entries" class="w-48" />
      <USelectMenu disabled :items="entries" class="w-48" />
      <UInputNumber disabled :default-value="5" class="w-48" />
      <UColorPicker disabled />
      <fieldset disabled><UButton label="Button" /><USwitch label="Label" /></fieldset>
      <span role="checkbox" aria-checked="true" aria-readonly="true">Plain</span>
    </div>

    <UInput id="c-input" />
    <UInput id="c-input-disabled" disabled />
    <UInput id="c-input-readonly" readonly />
    <UTextarea id="c-textarea" />
    <div id="c-number"><UInputNumber :min="0" :default-value="0" class="w-48" /></div>
    <div id="c-number-readonly"><UInputNumber :default-value="5" readonly class="w-48" /></div>
    <div id="c-tags"><UInputTags :default-value="['One']" class="w-48" /></div>

    <USelect id="c-select" :items="items" class="w-48" />
    <USelect id="c-select-disabled" :items="items" disabled class="w-48" />
    <USelectMenu id="c-select-menu" :items="entries" class="w-48" />
    <div id="c-input-menu"><UInputMenu :items="entries" class="w-48" /></div>
    <UListbox id="c-listbox" :items="entries" class="w-48" />
    <UCommandPalette id="c-palette" :groups="[{ id: 'all', items: entries }]" :autofocus="false" class="w-72" />
    <UDropdownMenu :items="menu"><UButton id="c-menu" label="Menu" /></UDropdownMenu>
    <UContextMenu :items="menu"><div id="c-context" class="p-4">Context</div></UContextMenu>

    <UTable id="c-table" :data="rows" class="w-72" />
    <UTable id="c-table-select" :data="rows" class="w-72" :on-select="() => {}" />
    <!-- An app announces a whole group as unavailable and keeps its buttons in the tab order. -->
    <div id="c-group-off" role="group" aria-label="Unavailable" aria-disabled="true">
      <button type="button">Plain</button><UButton label="Button" /><USwitch label="Switch" />
      <UTable :data="rows" class="w-72" :on-select="() => {}" />
    </div>
    <!-- Its rail is a button with a resize cursor. -->
    <div class="relative h-40 w-72 translate-x-0 overflow-hidden"><USidebar id="c-sidebar" rail title="Sidebar" /></div>
  </main>
</template>
