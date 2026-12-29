<script setup lang="ts">
// Every component the ink skin draws, with its states; `data-force` names the state a capture holds.
const colors = ['primary', 'neutral', 'secondary', 'success', 'info', 'warning', 'error'] as const
const buttons = ['solid', 'outline', 'soft', 'subtle', 'ghost', 'link'] as const
const badges = ['solid', 'outline', 'soft', 'subtle'] as const
const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const states = ['rest', 'hover', 'active', 'focus-visible', 'disabled'] as const
const items = ['Draft', 'Review', 'Published']
const menu = [
  [{ label: 'Rename', icon: 'i-lucide-pencil', kbds: ['F2'] }, { label: 'Pinned', icon: 'i-lucide-pin', active: true }, { label: 'Move to', icon: 'i-lucide-folder', children: [{ label: 'Archive' }] }, { label: 'Locked', icon: 'i-lucide-lock', disabled: true }],
  [{ label: 'Delete', icon: 'i-lucide-trash-2', color: 'error' as const }],
]
const nav = [
  { label: 'Inbox', icon: 'i-lucide-inbox', badge: '4' },
  { label: 'Notebooks', icon: 'i-lucide-notebook', active: true },
  { label: 'Archive', icon: 'i-lucide-archive' },
  { label: 'Locked', icon: 'i-lucide-lock', disabled: true },
]
const tabs = [{ label: 'Notes' }, { label: 'Sources' }, { label: 'History' }]
const list = [{ label: 'Meeting notes', icon: 'i-lucide-file-text' }, { label: 'Reading list', icon: 'i-lucide-book' }, { label: 'Ideas', icon: 'i-lucide-lightbulb' }, { label: 'Old plans', icon: 'i-lucide-map', disabled: true }]
const picked = ref('Review')
const note = ref(list[1])
const text = ref('Field notes')
const count = ref(3)
const radio = ref('a')
const toast = useToast()
const inline = { portal: false, modal: false } as const
</script>

<template>
  <main id="ink" class="grid gap-6 p-6">
    <h1 class="text-2xl font-semibold">Notebook</h1>
    <section data-ink="button" class="grid gap-3">
      <div v-for="c in colors" :key="c" class="flex flex-wrap items-center gap-3">
        <UButton v-for="v in buttons" :key="v" :data-button="`${c}/${v}`" :color="c" :variant="v">{{ c }} {{ v }}</UButton>
        <UButton v-for="v in buttons" :key="`i-${v}`" :data-icon-button="`${c}/${v}`" :color="c" :variant="v" icon="i-lucide-pencil" :aria-label="`${c} ${v}`" />
      </div>
      <div v-for="s in states" :key="s" class="flex flex-wrap items-center gap-3" :data-force="s">
        <span class="w-24 text-sm text-muted">{{ s }}</span>
        <UButton v-for="v in buttons" :key="v" :variant="v" :disabled="s === 'disabled'" data-state-button>{{ v }}</UButton>
        <UButton color="neutral" variant="outline" :disabled="s === 'disabled'" data-state-button>neutral</UButton>
        <UButton color="error" variant="outline" :disabled="s === 'disabled'" data-state-button>delete</UButton>
        <UButton color="neutral" variant="ghost" icon="i-lucide-star" aria-label="Star" :disabled="s === 'disabled'" data-state-button />
        <UButton color="neutral" variant="outline" icon="i-lucide-star" aria-label="Star" :disabled="s === 'disabled'" data-state-button />
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <UButton v-for="s in sizes" :key="s" :size="s" icon="i-lucide-plus">Size {{ s }}</UButton>
        <UButton v-for="s in sizes" :key="`i-${s}`" :size="s" variant="outline" icon="i-lucide-plus" :aria-label="s" />
        <UButton loading>Saving</UButton>
        <UButton class="rounded-full" variant="outline" data-pill>Pill</UButton>
        <UButton id="ink-frameless" class="[border-image-source:none]!" variant="outline">Frameless</UButton>
        <UFieldGroup data-group><UButton variant="outline">Day</UButton><UButton variant="outline">Week</UButton><UButton>Month</UButton></UFieldGroup>
      </div>
    </section>

    <section data-ink="field" class="grid grid-cols-4 gap-x-6 gap-y-5">
      <UFormField label="Title" description="Shown in the list" help="At most 80 characters" required><UInput id="ink-input" v-model="text" class="w-full" /></UFormField>
      <UFormField label="Hover"><UInput placeholder="Placeholder" class="w-full" data-force="hover" /></UFormField>
      <UFormField label="Focus"><UInput model-value="Writing" class="w-full" data-force="focus-visible" /></UFormField>
      <UFormField label="Error" error="Enter an address"><UInput id="ink-invalid" model-value="ada@" icon="i-lucide-mail" class="w-full" /></UFormField>
      <UFormField label="Disabled"><UInput id="ink-disabled" model-value="Not now" disabled class="w-full" /></UFormField>
      <UFormField label="Read only"><UInput id="ink-readonly" model-value="Printed" readonly class="w-full" /></UFormField>
      <UFormField label="Select"><USelect id="ink-select" v-model="picked" :items="items" class="w-full" /></UFormField>
      <UFormField label="Select, error" error="Choose one"><USelect id="ink-select-invalid" :items="items" placeholder="Choose" class="w-full" /></UFormField>
      <UFormField label="Select menu"><USelectMenu id="ink-select-menu" v-model="picked" :items="items" class="w-full" /></UFormField>
      <UFormField label="Input menu"><UInputMenu id="ink-input-menu" v-model="picked" :items="items" class="w-full" /></UFormField>
      <UFormField label="Number"><UInputNumber id="ink-number" v-model="count" class="w-full" /></UFormField>
      <UFormField label="Select, disabled"><USelect id="ink-select-disabled" v-model="picked" :items="items" disabled class="w-full" /></UFormField>
      <UFormField label="Text area" class="col-span-2"><UTextarea id="ink-textarea" model-value="Two lines&#10;of ink" :rows="2" class="w-full" /></UFormField>
      <UFormField label="Soft"><UInput variant="soft" placeholder="Search" icon="i-lucide-search" class="w-full" /></UFormField>
      <UFormField label="Ghost"><UInput variant="ghost" placeholder="Untitled" class="w-full" /></UFormField>
    </section>

    <section data-ink="check" class="flex flex-wrap items-start gap-8">
      <div class="grid gap-3">
        <UCheckbox id="ink-check" label="To do" />
        <UCheckbox id="ink-check-on" :default-value="true" label="Done" />
        <UCheckbox default-value="indeterminate" label="Partly" />
        <UCheckbox :default-value="true" color="error" label="Error colour" />
      </div>
      <div class="grid gap-3">
        <UCheckbox label="Hover" data-force="hover" />
        <UCheckbox label="Focus" :default-value="true" data-force="focus-visible" />
        <UCheckbox id="ink-check-disabled" disabled label="Disabled" />
        <UCheckbox disabled :default-value="true" label="Disabled, done" />
      </div>
      <URadioGroup id="ink-radio" v-model="radio" legend="Paper" :items="[{ label: 'Ruled', value: 'a' }, { label: 'Dotted', value: 'b' }, { label: 'Sold out', value: 'c', disabled: true }]" />
      <URadioGroup id="ink-radio-card" model-value="a" variant="card" :items="[{ label: 'Card, chosen', value: 'a' }, { label: 'Card', value: 'b' }]" />
      <div class="grid gap-3">
        <USwitch id="ink-switch" label="Off" />
        <USwitch id="ink-switch-on" :default-value="true" label="On" />
        <USwitch disabled label="Disabled" />
        <USwitch id="ink-switch-icon" :default-value="true" checked-icon="i-lucide-check" label="With icon" />
      </div>
      <div class="grid w-56 gap-4">
        <UProgress :model-value="40" />
        <USlider :default-value="60" />
        <USeparator />
        <USeparator label="or" />
      </div>
    </section>

    <section data-ink="note" class="grid gap-3">
      <div v-for="v in badges" :key="v" class="flex flex-wrap items-center gap-3">
        <UBadge v-for="c in colors" :key="c" :data-badge="`${c}/${v}`" :color="c" :variant="v">{{ c }}</UBadge>
        <UBadge v-if="v === 'solid'" icon="i-lucide-star" variant="soft">icon</UBadge>
        <template v-if="v === 'outline'"><UAvatar alt="Ada Lovelace" /><UAvatar icon="i-lucide-user" /><UAvatar alt="Grace Hopper" size="lg" /></template>
      </div>
      <div class="grid grid-cols-4 gap-3">
        <template v-for="v in ['solid', 'subtle'] as const" :key="v">
          <UAlert v-for="c in colors" :key="c" :data-alert="`${c}/${v}`" :color="c" :variant="v" :title="`${c}, ${v}`" description="A line in the margin." />
        </template>
        <UAlert color="warning" variant="soft" icon="i-lucide-cloud-off" title="Own icon" description="No drawn sign." />
        <UAlert color="success" variant="outline" title="Outline" description="With a close button." close />
      </div>
    </section>

    <section data-ink="surface" class="grid grid-cols-4 gap-6">
      <UCard id="ink-card"><template #header>Card</template>A sheet on the table.<template #footer><UButton size="sm">Open</UButton></template></UCard>
      <UCard variant="subtle">Subtle card</UCard>
      <div class="grid content-start gap-4">
        <UTabs :items="tabs" :content="false" id="ink-tabs" />
        <UTabs :items="tabs" :content="false" variant="link" id="ink-tabs-link" />
      </div>
      <UTabs :items="tabs" :content="false" orientation="vertical" variant="link" />
      <UNavigationMenu id="ink-nav" :items="nav" orientation="vertical" class="w-full" />
      <UNavigationMenu :items="nav.slice(0, 2)" class="w-full" highlight />
      <UListbox id="ink-list" v-model="note" :items="list" class="w-full" />
    </section>

    <section data-ink="popup" class="relative grid h-[26rem] grid-cols-4 gap-6">
      <div><UDropdownMenu v-bind="inline" open :items="menu"><UButton id="ink-menu" color="neutral" variant="outline">Menu</UButton></UDropdownMenu></div>
      <div>
        <UContextMenu :items="menu"><div id="ink-context" class="rounded-md border border-dashed border-accented p-4 text-sm">Right-click here</div></UContextMenu>
        <UTooltip text="Saved a minute ago" :portal="false"><UButton id="ink-tooltip" class="mt-4" color="neutral" variant="ghost">Tooltip</UButton></UTooltip>
        <UPopover v-bind="inline" open><UButton id="ink-popover" class="mt-4" color="neutral" variant="outline">Popover</UButton><template #content><div class="p-4 text-sm">A note that floats.</div></template></UPopover>
      </div>
      <div>
        <UModal title="Delete the note?" description="It goes to the archive first."><UButton id="ink-modal" variant="outline">Dialog</UButton><template #footer><UButton color="neutral" variant="ghost">Cancel</UButton><UButton color="error">Delete</UButton></template></UModal>
        <USlideover title="Details" description="Beside the page"><UButton id="ink-slideover" class="ms-3" variant="outline">Side sheet</UButton><template #body>Body</template></USlideover>
        <UButton id="ink-toast" class="ms-3" variant="outline" @click="toast.add({ title: 'Saved', description: 'Two pages kept.', color: 'success', duration: 0 }); toast.add({ title: 'Offline', color: 'warning', duration: 0 })">Toast</UButton>
      </div>
    </section>
  </main>
</template>
