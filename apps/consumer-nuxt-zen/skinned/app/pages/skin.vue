<script setup lang="ts">
import { h } from 'vue'
import { UButton, UInput } from '#components'
import { useDesignSystem } from '@osmova/design-system/vue'

const Dot = () => h('svg', { 'viewBox': '0 0 16 16', 'data-slot': 'leadingIcon', 'class': 'glyph size-full' }, [h('circle', { cx: 8, cy: 8, r: 6, fill: 'currentColor' })])
const barSizes = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'] as const
const variants = ['solid', 'outline', 'soft', 'subtle', 'ghost', 'link'] as const
const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const items = ['One', 'Two', 'Three']
const menu = [[{ label: 'Profile' }, { label: 'Settings', children: [{ label: 'Theme' }] }, { label: 'Locked', disabled: true }], [{ label: 'Sign out', color: 'error' as const }]]
const tabs = [{ label: 'First', content: 'First panel' }, { label: 'Second', content: 'Second panel' }, { label: 'Third', content: 'Third panel' }]
const popups = ['popover', 'menu', 'select', 'select menu', 'modal', 'tooltip'] as const
const toast = useToast()
const ds = useDesignSystem()
onMounted(() => Object.assign(window, { skin: { variant: (variant: 'zen' | 'ink') => ds.set({ variant }) } }))
const popup = ref('')
const Inside = () => h('div', { 'data-inside': '', 'class': 'grid justify-items-start' }, [
  h(UButton, { label: 'Apply' }),
  h(UButton, { 'icon': 'i-lucide-x', 'aria-label': 'Icon' }),
  h(UInput, { modelValue: 'Text', class: 'w-24', ui: { trailing: 'pe-1' } }, { trailing: () => h('span', h(UButton, { 'variant': 'link', 'icon': 'i-lucide-x', 'aria-label': 'Clear' })) }),
])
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
    <section class="grid gap-3">
      <div v-for="s in sizes" :key="s" :data-row="s" class="flex items-start gap-3">
        <UButton :size="s">Send</UButton>
        <UInput :size="s" model-value="One line" aria-label="One line" />
        <UTextarea :size="s" :rows="1" icon="i-lucide-x" trailing-icon="i-lucide-x" model-value="One row" aria-label="One row" data-rows="one" />
        <UTextarea :size="s" :rows="1" autoresize :model-value="'First\nSecond'" aria-label="It grows" data-rows="grown" />
        <UTextarea :size="s" :rows="3" model-value="Three rows" aria-label="Three rows" data-rows="three" />
      </div>
    </section>
    <section class="grid gap-3">
      <div v-for="s in sizes" :key="s" :data-fit="s" class="flex flex-wrap items-start gap-3">
        <UInput :size="s" model-value="Typography" aria-label="Typography" class="w-32" />
        <USelect :size="s" :items="['Typography']" default-value="Typography" aria-label="Typography" class="w-40" />
        <USelect :size="s" :items="['Typography']" placeholder="Typography" aria-label="Typography" class="w-40" />
        <USelectMenu :size="s" :items="['Typography']" default-value="Typography" aria-label="Typography" class="w-40" />
        <UInputTags :size="s" :default-value="['Typography']" aria-label="Typography" class="w-96" />
        <UInputTags :size="s" placeholder="Typography" aria-label="Typography" class="w-40" />
        <UButton :size="s" class="max-w-20" color="neutral" variant="outline">Typography</UButton>
      </div>
      <div v-for="s in (['sm', 'md', 'lg'] as const)" :key="s" :data-tags="s" :inert="s !== 'md'" class="flex flex-wrap items-start gap-3">
        <UInput :size="s" aria-label="Field" class="w-64" />
        <UInputMenu multiple :size="s" :items="['Oak', 'Linen']" :default-value="['Oak', 'Linen']" aria-label="Tags" class="w-64" />
        <UInputTags :size="s" :default-value="['Oak', 'Linen']" aria-label="Tags" class="w-64" />
        <UInputMenu multiple :size="s" :items="['Oak', 'Linen', 'Cotton']" :default-value="['Oak', 'Linen', 'Cotton']" aria-label="Tags" class="w-48" />
        <UInputTags :size="s" :default-value="['Oak', 'Linen', 'Cotton']" aria-label="Tags" class="w-44" />
      </div>
      <div v-for="s in sizes" :key="s" :data-line="s" :inert="s !== 'md'" class="flex flex-wrap items-start gap-3">
        <UInput :size="s" model-value="One line" aria-label="Line" class="w-32" />
        <UInput :size="s" placeholder="One line" variant="soft" aria-label="Line" class="w-32" />
        <UTextarea :size="s" :rows="1" model-value="One line" aria-label="Line" class="w-32" />
        <UTextarea :size="s" :rows="1" autoresize placeholder="One line" aria-label="Line" class="w-32" />
        <USelect :size="s" :items="['One line']" default-value="One line" aria-label="Line" class="w-32" />
        <USelectMenu :size="s" :items="['One line']" default-value="One line" aria-label="Line" class="w-32" />
        <UInputMenu :size="s" :items="['One line']" default-value="One line" aria-label="Line" class="w-32" />
        <UInputNumber :size="s" :default-value="1" aria-label="Line" class="w-32" />
        <UInputTags :size="s" placeholder="One line" aria-label="Line" class="w-40" />
        <UInputDate :size="s" aria-label="Line" />
        <UInputTime :size="s" aria-label="Line" />
        <UPinInput :size="s" :length="2" :default-value="['1', '2']" aria-label="Line" />
      </div>
      <div class="flex flex-wrap items-start gap-3">
        <UButton id="s-line-toast" @click="toast.add({ title: 'Typography', duration: 0 })">One line</UButton>
        <UModal title="Typography"><UButton id="s-line-modal">One line</UButton><template #body>Text</template></UModal>
        <USlideover title="Typography"><UButton id="s-line-slideover">One line</UButton><template #body>Text</template></USlideover>
        <UDropdownMenu :items="[{ label: 'Typography', icon: 'i-lucide-x' }, { label: 'Without icon' }]"><UButton id="s-line-menu">Menu</UButton></UDropdownMenu>
        <USelect id="s-line-select" :items="['Typography', 'Other']" default-value="Typography" aria-label="Typography" class="w-40" />
        <UAlert id="s-line-alert" title="Typography" close class="w-60" />
        <div id="s-card-hover" class="w-24 bg-ods-bg-card hover:bg-ods-bg-card-hover">Card</div>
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
    <section class="flex items-center gap-4">
      <UNavigationMenu id="s-nav" :items="[{ label: 'Inbox', to: '/skin' }, { label: 'Archive', to: '/' }]" />
      <UPageCard id="s-linked" title="Workshop notes" description="Ideas for the next design review" to="/" />
      <USlideover title="Details" description="More information"><UButton id="s-panel">Details</UButton></USlideover>
      <UButton id="s-toast" @click="toast.add({ title: 'Saved', description: 'Changes saved', duration: 0 })">Notify</UButton>
    </section>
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
    <section class="grid gap-4">
      <div v-for="o in (['horizontal', 'vertical'] as const)" :key="o" class="flex flex-wrap items-start gap-4">
        <div v-for="s in barSizes" :key="s" :data-bar="`progress ${o} ${s}`" :class="o === 'vertical' ? 'h-25' : 'w-25'"><UProgress :orientation="o" :size="s" :model-value="40" /></div>
        <div v-for="s in sizes" :key="s" :data-bar="`slider ${o} ${s}`" :class="o === 'vertical' ? 'h-25' : 'w-25'"><USlider :orientation="o" :size="s" :default-value="40" :aria-label="s" /></div>
      </div>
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
