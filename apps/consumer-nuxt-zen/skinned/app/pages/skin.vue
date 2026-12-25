<script setup lang="ts">
import { h } from 'vue'

const Dot = () => h('svg', { 'viewBox': '0 0 16 16', 'data-slot': 'leadingIcon', 'class': 'glyph size-full' }, [h('circle', { cx: 8, cy: 8, r: 6, fill: 'currentColor' })])
const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'] as const
const variants = ['solid', 'outline', 'soft', 'subtle', 'ghost', 'link'] as const
const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const items = ['One', 'Two', 'Three']
const menu = [[{ label: 'Profile' }, { label: 'Settings', children: [{ label: 'Theme' }] }, { label: 'Locked', disabled: true }], [{ label: 'Sign out', color: 'error' as const }]]
const tabs = [{ label: 'First', content: 'First panel' }, { label: 'Second', content: 'Second panel' }, { label: 'Third', content: 'Third panel' }]
</script>

<template>
  <main id="skin" class="grid gap-5 p-6">
    <section class="grid gap-3">
      <div v-for="c in colors" :key="c" class="flex flex-wrap items-center gap-3">
        <UButton v-for="v in variants" :key="v" :data-button="`${c}/${v}`" :color="c" :variant="v">{{ c }} {{ v }}</UButton>
        <UButton :data-disabled-button="c" :color="c" disabled>Disabled</UButton>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <UButton v-for="s in sizes" :key="s" :size="s" :data-size="s">
          <template #leading="{ ui }"><span data-icon :class="ui.leadingIcon()"><Dot /></span></template>
          Size {{ s }}
        </UButton>
      </div>
    </section>
    <section class="flex items-center gap-3">
      <UButton v-for="s in sizes" :key="s" :size="s" icon="i-lucide-chevron-down" :data-square="s" :aria-label="`Icon ${s}`" />
      <UPagination id="s-pagination" :total="50" :items-per-page="10" />
      <USelect id="s-select-icon" :items="items" icon="i-lucide-x" default-value="Two" aria-label="With an icon" />
      <UInput id="s-input-icon" icon="i-lucide-x" aria-label="With an icon" />
      <UBadge id="s-badge-icon" icon="i-lucide-x">Icon</UBadge>
      <UAlert id="s-alert-icon" class="w-40" icon="i-lucide-x" title="Icon" />
    </section>
    <div class="grid grid-cols-3 items-start gap-6">
      <section class="grid gap-4">
        <UFormField label="Name" description="As on your card" help="Shown on invoices"><UInput id="s-input" class="w-full" placeholder="Ada Lovelace" /></UFormField>
        <UFormField label="Email" error="Enter an email address"><UInput id="s-invalid" class="w-full" placeholder="ada@example.com" /></UFormField>
        <UInput id="s-readonly" model-value="Read only" readonly aria-label="Read only" />
        <UInput id="s-disabled" placeholder="Disabled" disabled aria-label="Disabled" />
        <UTextarea id="s-textarea" placeholder="Notes" aria-label="Notes" />
        <USelect id="s-select" :items="items" default-value="Two" aria-label="Choice" />
      </section>
      <section class="grid gap-4">
        <div class="flex gap-6"><UCheckbox id="s-check" label="Off" /><UCheckbox id="s-check-on" label="On" :default-value="true" /></div>
        <URadioGroup id="s-radio" :items="items" default-value="Two" orientation="horizontal" />
        <div class="flex gap-6"><USwitch id="s-switch" label="Off" /><USwitch id="s-switch-on" label="On" :default-value="true" /></div>
        <UTabs id="s-tabs" :items="tabs" />
        <UProgress id="s-progress" :model-value="40" />
        <USeparator id="s-separator" label="or" />
        <div class="flex items-center gap-2">
          <UBadge id="s-badge">Solid</UBadge><UBadge id="s-badge-soft" color="success" variant="soft">Soft</UBadge><UBadge id="s-badge-subtle" color="info" variant="subtle">Subtle</UBadge>
          <UBadge id="s-badge-neutral" color="neutral" variant="outline">Neutral</UBadge><UAvatar id="s-avatar" alt="Ada Lovelace" />
        </div>
      </section>
      <section class="grid gap-4">
        <UCard id="s-card">
          <template #header>Card title</template>
          Card body
          <template #footer><UButton size="sm">Action</UButton></template>
        </UCard>
        <UAlert id="s-alert" title="Heads up" description="Something to know" />
        <UAlert id="s-alert-soft" color="warning" variant="subtle" title="Careful" description="Something changed" />
        <div class="flex gap-2">
          <UTooltip text="Tooltip text"><UButton id="s-tooltip" color="neutral" variant="outline">Tooltip</UButton></UTooltip>
          <UDropdownMenu :items="menu"><UButton id="s-menu" color="neutral" variant="outline">Menu</UButton></UDropdownMenu>
          <UModal title="Dialog title" description="Dialog description">
            <UButton id="s-dialog" color="neutral" variant="outline">Dialog</UButton>
            <template #body>Dialog body</template>
            <template #footer><UButton>Confirm</UButton></template>
          </UModal>
        </div>
      </section>
    </div>
    <section class="grid gap-3">
      <div v-for="c in colors" :key="c" :data-state-color="c" class="flex flex-wrap items-center gap-3">
        <UCheckbox :color="c" :default-value="true" :label="c" />
        <URadioGroup :color="c" :items="items" default-value="Two" />
        <USwitch :color="c" label="Off" /><USwitch :color="c" label="On" :default-value="true" />
        <UProgress :color="c" :model-value="40" class="w-24" />
        <USlider :color="c" :default-value="40" class="w-24" :aria-label="c" />
        <UTabs v-for="v in (['pill', 'link'] as const)" :key="v" :data-tabs="v" :color="c" :variant="v" :items="tabs" :content="false" />
      </div>
      <UTabs data-tabs="vertical" orientation="vertical" :items="tabs" :content="false" />
    </section>
  </main>
</template>
