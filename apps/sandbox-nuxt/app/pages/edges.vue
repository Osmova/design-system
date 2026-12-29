<script setup lang="ts">
import { h } from 'vue'
import { UButton, UInput } from '#components'

// Edge gate only: parts that draw their edge with the default border, and dividers and cards that must not follow them.
const items = ['One', 'Two']
const entries = items.map((label) => ({ label }))
const groups = [entries, [{ label: 'Other' }]]
const barSizes = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'] as const
const rows = [{ name: 'Ada' }, { name: 'Grace' }]
const popups = ['popover', 'menu', 'select', 'select menu', 'modal', 'tooltip'] as const
const popup = ref('')
const Inside = () => h('div', { 'data-inside': '', 'class': 'grid justify-items-start' }, [
  h(UButton, { label: 'Apply' }),
  h(UButton, { 'icon': 'i-lucide-x', 'aria-label': 'Icon' }),
  h(UInput, { modelValue: 'Text', class: 'w-24', ui: { trailing: 'pe-1' } }, { trailing: () => h('span', h(UButton, { 'variant': 'link', 'icon': 'i-lucide-x', 'aria-label': 'Clear' })) }),
])
</script>

<template>
  <main class="flex flex-col items-start gap-4 p-4">
    <div id="edge-file"><UFileUpload label="Drop files" position="inside" layout="list" multiple class="w-72" /></div>
    <div id="edge-file-button"><UFileUpload variant="button" /></div>
    <div id="edge-file-highlight"><UFileUpload label="Drop files" highlight class="w-72" /></div>
    <div id="edge-file-disabled"><UFileUpload label="Drop files" disabled class="w-72" /></div>
    <UFormField id="edge-file-invalid" label="File" error="Add a file"><UFileUpload label="Drop files" class="w-72" /></UFormField>
    <div id="edge-listbox"><UListbox :items="groups" value-key="label" filter class="w-48" /></div>
    <div id="edge-listbox-plain"><UListbox :items="entries" value-key="label" class="w-48" /></div>
    <div id="edge-listbox-highlight"><UListbox :items="entries" value-key="label" highlight class="w-48" /></div>
    <UFormField id="edge-listbox-invalid" label="List" error="Pick one"><UListbox :items="entries" value-key="label" class="w-48" /></UFormField>
    <div id="edge-prompt">
      <UChatPrompt :autofocus="false" class="w-72">
        <template #header><USeparator /></template>
        <template #footer><UButton size="xs" label="Attach" /></template>
      </UChatPrompt>
    </div>
    <div id="edge-prompt-subtle"><UChatPrompt :autofocus="false" variant="subtle" class="w-72" /></div>
    <div id="edge-prompt-soft"><UChatPrompt :autofocus="false" variant="soft" class="w-72" /></div>
    <div id="edge-checkbox"><UCheckbox variant="card" indicator="hidden" label="Card" class="w-48" /></div>
    <div id="edge-checkbox-checked"><UCheckbox variant="card" indicator="hidden" label="Card" :default-value="true" class="w-48" /></div>
    <div id="edge-checkbox-group"><UCheckboxGroup variant="table" indicator="hidden" :items="items" /></div>
    <div id="edge-checkbox-visible"><UCheckbox variant="card" label="Card" class="w-48" /></div>
    <div id="edge-radio"><URadioGroup variant="card" indicator="hidden" :items="items" /></div>
    <div id="edge-radio-table"><URadioGroup variant="table" indicator="hidden" :items="items" /></div>
    <div id="edge-radio-visible"><URadioGroup variant="card" :items="items" /></div>
    <div id="edge-card"><UCard class="w-72"><template #header>Title</template>Text</UCard></div>
    <div id="edge-separator" class="w-72"><USeparator /></div>
    <div id="edge-table"><UTable :data="rows" class="w-72" /></div>
    <section class="flex flex-wrap items-center gap-2">
      <UButton v-for="size in (['xs', 'sm', 'md', 'lg', 'xl'] as const)" :key="size" :size="size" icon="i-lucide-x" :data-square="size" :aria-label="`Icon ${size}`" />
      <UPagination id="edge-pagination" :total="50" :items-per-page="10" />
      <USelect id="edge-select-icon" :items="['One']" icon="i-lucide-x" aria-label="With an icon" />
    </section>
    <section class="grid gap-3">
      <div v-for="c in colors" :key="c" :data-state-color="c" class="flex flex-wrap items-center gap-3">
        <UCheckbox :color="c" :default-value="true" :label="c" />
        <URadioGroup :color="c" :items="['One', 'Two']" default-value="Two" />
        <USwitch :color="c" label="Off" /><USwitch :color="c" label="On" :default-value="true" />
        <UProgress :color="c" :model-value="40" class="w-24" />
        <USlider :color="c" :default-value="40" class="w-24" :aria-label="c" />
        <UTabs v-for="v in (['pill', 'link'] as const)" :key="v" :data-tabs="v" :color="c" :variant="v" :items="entries" :content="false" />
      </div>
      <UTabs data-tabs="vertical" orientation="vertical" :items="entries" :content="false" />
    </section>
    <section class="grid gap-4">
      <div v-for="o in (['horizontal', 'vertical'] as const)" :key="o" class="flex flex-wrap items-start gap-4">
        <div v-for="s in barSizes" :key="s" :data-bar="`progress ${o} ${s}`" :class="o === 'vertical' ? 'h-25' : 'w-25'"><UProgress :orientation="o" :size="s" :model-value="40" /></div>
        <div v-for="s in sizes" :key="s" :data-bar="`slider ${o} ${s}`" :class="o === 'vertical' ? 'h-25' : 'w-25'"><USlider :orientation="o" :size="s" :default-value="40" :aria-label="s" /></div>
      </div>
      <div data-rail="zero" class="w-25"><USlider :default-value="0" aria-label="Zero" /></div>
      <div data-rail="horizontal" class="w-25"><USlider :default-value="40" aria-label="Horizontal" /></div>
      <div data-rail="vertical" class="h-25"><USlider orientation="vertical" :default-value="40" aria-label="Vertical" /></div>
      <UProgress id="f-progress" color="#0a7d55" :model-value="40" class="w-25" />
      <div class="flex flex-wrap items-start gap-4">
        <div data-choice="off"><UCheckbox variant="card" indicator="hidden" icon="i-lucide-x" label="Off" /></div>
        <div data-choice="on"><UCheckbox variant="card" indicator="hidden" icon="i-lucide-x" label="On" :default-value="true" /></div>
        <UCheckboxGroup id="f-checkbox-table" variant="table" indicator="hidden" :items="['One', 'Two']" :default-value="['Two']" />
        <URadioGroup v-for="v in (['card', 'table'] as const)" :id="`f-radio-${v}`" :key="v" :variant="v" indicator="hidden" :items="[{ label: 'One', value: 'One', icon: 'i-lucide-x' }, { label: 'Two', value: 'Two', icon: 'i-lucide-x' }]" default-value="Two" />
      </div>
      <UPagination id="f-pagination" :total="50" :items-per-page="10" :default-page="2" />
      <UDropdownMenu :items="['One', 'Two', 'Three'].map((label) => ({ label }))"><UButton id="f-menu" color="neutral" variant="outline">Menu</UButton></UDropdownMenu>
      <UTabs id="f-tabs" :items="[{ label: 'One', icon: 'i-lucide-x' }, { label: 'Two', icon: 'i-lucide-x' }]" :content="false" />
      <div class="flex gap-2"><UAvatar id="f-avatar" icon="i-lucide-x" /><UAvatar id="f-avatar-primary" color="primary" icon="i-lucide-x" /></div>
      <div class="grid w-64 gap-3">
        <div v-for="s in (['rest', 'disabled', 'invalid'] as const)" :key="s" :data-field="s" class="grid gap-2">
          <UFormField :error="s === 'invalid'">
            <div class="grid gap-2">
              <UInput placeholder="Input" :disabled="s === 'disabled'" />
              <UTextarea placeholder="Textarea" :rows="1" :disabled="s === 'disabled'" />
              <USelect :items="['One', 'Two']" placeholder="Select" :disabled="s === 'disabled'" />
              <UCheckbox label="Checkbox" :disabled="s === 'disabled'" />
              <URadioGroup :items="['Radio']" :disabled="s === 'disabled'" />
            </div>
          </UFormField>
        </div>
      </div>
      <UInput id="f-readonly" model-value="Read only" readonly class="w-64" />
      <UDropdownMenu :items="[{ label: 'Plain' }, { label: 'Active', active: true, to: '#active' }, { label: 'More', children: [{ label: 'Inside' }] }, { label: 'Last' }]"><UButton id="f-submenu" color="neutral" variant="outline">Submenu</UButton></UDropdownMenu>
      <USelect id="f-select" :items="['One', 'Two', 'Three']" default-value="Three" class="w-64" />
      <UListbox id="f-listbox" :items="[{ label: 'One' }, { label: 'Two' }, { label: 'Three' }]" value-key="label" default-value="Three" class="w-64" />
    </section>
    <section id="in-field" class="grid justify-items-start gap-2">
      <div v-for="s in sizes" :key="s" class="flex items-start gap-3">
        <div v-for="o in (['horizontal', 'vertical'] as const)" :key="o" :data-number="`${o} ${s}`"><UInputNumber :size="s" :orientation="o" :default-value="3" :class="s === 'xl' ? 'w-24' : 'w-20'" /></div>
        <div v-for="v in (['link', 'ghost'] as const)" :key="v" :data-in-field="`input ${v} ${s}`">
          <UInput :size="s" model-value="Text" class="w-24" :ui="{ trailing: 'pe-1' }"><template #trailing><UButton :size="s" :variant="v" color="neutral" icon="i-lucide-x" aria-label="Clear" /></template></UInput>
        </div>
        <div :data-in-field="`input menu ${s}`"><UInputMenu :size="s" :items="['One', 'Two']" default-value="One" clear class="w-24" /></div>
        <div :data-in-field="`select menu ${s}`"><USelectMenu :size="s" :items="['One', 'Two']" default-value="One" clear class="w-24" /></div>
      </div>
      <div class="flex items-start gap-3">
        <div v-for="v in (['link', 'ghost'] as const)" :key="v" :data-wrapped="v">
          <UInput model-value="Text" class="w-24" :ui="{ trailing: 'pe-1' }"><template #trailing><span><UButton :variant="v" color="neutral" icon="i-lucide-x" aria-label="Clear" /></span></template></UInput>
        </div>
        <div data-wrapped="textarea">
          <UTextarea model-value="Text" :rows="1" class="w-24" :ui="{ trailing: 'pe-1' }"><template #trailing><span><UButton variant="link" color="neutral" icon="i-lucide-x" aria-label="Clear" /></span></template></UTextarea>
        </div>
        <div data-wrapped="collapsible">
          <UInput model-value="Text" class="w-24" :ui="{ trailing: 'pe-1' }"><template #trailing><UCollapsible default-open><template #content><UButton variant="link" color="neutral" icon="i-lucide-x" aria-label="Clear" /></template></UCollapsible></template></UInput>
        </div>
        <UInput model-value="Text" class="w-24"><template #trailing><UButton data-resized="field" variant="link" color="neutral" icon="i-lucide-x" class="h-6" aria-label="Clear" /></template></UInput>
        <UButton data-resized="alone" icon="i-lucide-x" class="h-6" aria-label="Clear" />
      </div>
      <div class="flex items-start gap-3">
        <UButton data-inline-size label="Apply" />
        <button v-for="p in popups" :key="p" :data-open-popup="p" @click="popup = p">{{ p }}</button>
        <UInput v-for="p in popups" :key="p" model-value="Text" class="w-24"><template #trailing>
          <UPopover v-if="p === 'popover'" :portal="false" :open="popup === p"><i /><template #content><Inside /></template></UPopover>
          <UDropdownMenu v-else-if="p === 'menu'" :portal="false" :open="popup === p" :items="[{ label: 'One' }]"><i /><template #content-top><Inside /></template></UDropdownMenu>
          <USelect v-else-if="p === 'select'" :portal="false" :open="popup === p" :items="['One']"><template #content-top><Inside /></template></USelect>
          <USelectMenu v-else-if="p === 'select menu'" :portal="false" :content="{ position: 'inline' }" :search-input="false" :open="popup === p" :items="['One']"><template #content-top><Inside /></template></USelectMenu>
          <UModal v-else-if="p === 'modal'" :portal="false" :open="popup === p" title="Title" description="Text"><template #body><Inside /></template></UModal>
          <UTooltip v-else :portal="false" :open="popup === p" :ui="{ content: 'h-auto' }"><i /><template #content><Inside /></template></UTooltip>
        </template></UInput>
      </div>
      <USelectMenu id="g-select-menu" :items="['One', 'Two']" default-value="One" class="w-40" />
      <div id="g-input-menu"><UInputMenu :items="['One', 'Two']" default-value="One" class="w-40" /></div>
      <div id="g-input-menu-tags"><UInputMenu multiple :items="['One', 'Two']" :default-value="['One']" class="w-40" /></div>
      <div id="g-input-tags"><UInputTags :default-value="['One']" class="w-40" /></div>
      <UContextMenu :items="[{ label: 'Checked', type: 'checkbox', checked: true }, { label: 'More', children: [{ label: 'Inside' }] }]"><div id="g-context" class="p-2">Context</div></UContextMenu>
    </section>
  </main>
</template>
