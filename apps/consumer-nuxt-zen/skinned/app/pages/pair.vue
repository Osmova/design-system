<script setup lang="ts">
// The parts both skins paint, with the merged skins chosen at run time: a skin merged alone is the reference.
import { mergeSkins } from '@osmova/design-system/nuxt-ui'
import { inkSkin } from '@osmova/design-system/nuxt-ui/skins/ink'
import { zenSkin } from '@osmova/design-system/nuxt-ui/skins/zen'
import { useDesignSystem } from '@osmova/design-system/vue'

const ds = useDesignSystem()
const config = useAppConfig() as { ui: Record<string, unknown> }
const SETS = { both: [zenSkin, inkSkin], zen: [zenSkin], ink: [inkSkin], none: [] }
const merged = ref<keyof typeof SETS>('both')
const components = Object.keys(mergeSkins(SETS.both))
function merge(name: keyof typeof SETS) {
  const ui = mergeSkins(SETS[name]) as Record<string, unknown>
  for (const key of components) config.ui[key] = ui[key]
  merged.value = name
}
// The page, or one open popup or panel in its place. The test drives it through `window.pair`, since a panel covers the buttons.
const part = ref('page')
const toast = useToast()
function show(name: string) {
  part.value = name
  if (name === 'toast') for (const color of ['success', 'error', 'neutral'] as const) toast.add({ title: 'Saved', description: 'Two pages kept.', color, duration: 0, actions: [{ label: 'Undo' }] })
}
onMounted(() => Object.assign(window, { pair: { merge, show, variant: (variant: 'zen' | 'ink' | 'default') => ds.set({ variant }) } }))
const colors = ['primary', 'success', 'warning', 'error', 'neutral'] as const
const variants = ['solid', 'outline', 'soft', 'subtle', 'ghost', 'link'] as const
const items = ['One', 'Two', 'Three']
const options = [...items.map((label) => ({ label, value: label })), { label: 'Locked', value: 'Locked', disabled: true }]
const tabs = [{ label: 'First' }, { label: 'Second' }]
const nav = [{ label: 'Inbox', active: true }, { label: 'Archive' }]
const menu = [{ label: 'Rename' }, { label: 'Move to', children: [{ label: 'Archive' }] }, { label: 'Pinned', active: true }, { label: 'Shown', type: 'checkbox' as const, checked: true }, { label: 'Locked', disabled: true }, { label: 'Delete', color: 'error' as const }]
const inline = { portal: false, modal: false } as const
const open = { portal: false, open: true } as const
const fieldProps = [{ error: 'Check the value' }, {}]
const highlightProps = [{}, { color: 'success', highlight: true }] as const
const cardClicks = reactive({ page: 0, link: 0, button: 0, control: 0, 'role-link': 0, 'role-button': 0 })
</script>

<template>
  <main class="grid gap-5 p-6">
    <nav class="flex gap-2">
      <button v-for="v in (['zen', 'ink'] as const)" :id="`v-${v}`" :key="v" type="button" @click="ds.set({ variant: v })">{{ v }}</button>
      <button v-for="(_, name) in SETS" :id="`merge-${name}`" :key="name" type="button" @click="merge(name)">{{ name }}</button>
      <output id="merged">{{ merged }}</output>
    </nav>
    <div v-if="part === 'highlights'" class="grid grid-cols-2 gap-6" :key="merged">
      <div v-for="(props, i) in highlightProps" :key="i" :data-highlight="i" class="grid justify-items-start gap-4">
        <UFormField v-bind="fieldProps[i]"><USelectMenu v-bind="props" :items="items" /></UFormField>
        <UFormField v-bind="fieldProps[i]"><UInputMenu v-bind="props" :items="items" /></UFormField>
        <UFormField v-bind="fieldProps[i]"><UInputNumber v-bind="props" :increment="false" :decrement="false" /></UFormField>
        <UFormField v-bind="fieldProps[i]"><UInputDate v-bind="props" /></UFormField>
        <UFormField v-bind="fieldProps[i]"><UInputTime v-bind="props" /></UFormField>
        <UFormField v-bind="fieldProps[i]"><UPinInput v-bind="props" :length="3" /></UFormField>
      </div>
    </div>
    <div v-else-if="part === 'states'" :key="`states-${merged}`" class="grid max-w-2xl gap-5">
      <div id="chosen-buttons" class="flex items-center gap-4 p-4">
        <UButton aria-pressed="true">Pinned</UButton>
        <UPagination :page="2" :total="30" />
      </div>
      <div id="solid-alerts" class="grid grid-cols-2 gap-3 p-4">
        <UAlert v-for="c in colors" :key="c" :color="c" :title="c" variant="solid" close />
      </div>
      <div id="linked-cards" class="grid grid-cols-2 gap-6 p-4">
        <UPageCard title="Notebook" description="Open the notebook" to="#notebook" data-card-target="page" :data-clicks="cardClicks.page" @click.prevent="cardClicks.page++" />
        <UCard :as="'a'" href="#archive" data-card-target="link" :data-clicks="cardClicks.link" @click.prevent="cardClicks.link++">Archive</UCard>
        <UCard :as="'button'" type="button" data-card-target="button" :data-clicks="cardClicks.button" @click="cardClicks.button++">Pin note</UCard>
        <UCard data-card-plain>
          <div class="grid gap-3">
            <UInput placeholder="Card field" />
            <UButton :data-clicks="cardClicks.control" @click="cardClicks.control++">Card button</UButton>
            <UCheckbox label="Card checkbox" />
          </div>
        </UCard>
        <UCard v-for="role in (['link', 'button'] as const)" :key="role" :role="role" tabindex="0"
          :data-card-target="`role-${role}`" :data-clicks="cardClicks[`role-${role}`]" @click="cardClicks[`role-${role}`]++">
          <div class="flex items-center justify-between">
            <ULink :to="`#related-${role}`" @click.stop>Related note</ULink>
            <UDropdownMenu :items="menu">
              <UButton @click.stop>Note actions</UButton>
            </UDropdownMenu>
          </div>
        </UCard>
      </div>
      <div id="touch-controls" class="grid justify-items-start gap-4">
        <UInput placeholder="A field" />
        <UCheckbox label="A checkbox" />
        <URadioGroup :items="items" legend="A choice" />
      </div>
    </div>
    <div v-else-if="part === 'surfaces'" :key="merged">
      <UModal v-bind="open" title="Edit the note" description="Review the changes.">
        <template #body><UInput placeholder="Name" /></template>
        <template #footer><UButton color="neutral" variant="outline">Cancel</UButton><UButton color="neutral">Save</UButton></template>
      </UModal>
    </div>
    <div v-else-if="part === 'surface-popover'" :key="merged">
      <UPopover v-bind="open">
        <UButton>Details</UButton>
        <template #content>
          <div class="flex gap-2 p-4"><UButton color="neutral" variant="outline">Cancel</UButton><UButton color="neutral">Save</UButton></div>
        </template>
      </UPopover>
    </div>
    <div v-else-if="part === 'motion-tooltip'" :key="merged">
      <UTooltip :portal="false" :delay-duration="50" text="Rename"><UButton>Tooltip</UButton></UTooltip>
    </div>
    <div v-else-if="part === 'popups'" id="pair" :key="merged" class="grid grid-cols-3 gap-x-6 gap-y-56 pb-56">
      <USelect v-bind="open" model-value="Two" value-key="value" :items="options" class="w-48" />
      <USelectMenu v-bind="open" model-value="Two" value-key="value" :items="options" class="w-48" />
      <UInputMenu v-bind="open" model-value="Two" value-key="value" :items="options" class="w-48" />
      <UPopover v-bind="open"><UButton variant="outline">Popover</UButton><template #content><p class="p-4">A note.</p></template></UPopover>
      <UTooltip v-bind="open" text="Rename" :kbds="['F2']"><UButton variant="soft">Tooltip</UButton></UTooltip>
      <UCommandPalette :groups="[{ id: 'pages', label: 'Pages', items: items.map((label) => ({ label })) }]" />
      <UContextMenu :items="menu" :modal="false"><p id="context">Right-click</p></UContextMenu>
    </div>
    <div v-else-if="part === 'modal'" id="pair" :key="merged"><UModal v-bind="open" title="Delete the page?" description="It cannot be restored."><template #body>Body</template><template #footer><UButton color="error">Delete</UButton></template></UModal></div>
    <div v-else-if="part === 'slideover'" id="pair" :key="merged"><USlideover v-bind="open" title="Details" description="Of the page"><template #body>Body</template><template #footer><UButton>Close</UButton></template></USlideover></div>
    <div v-else-if="part === 'page'" id="pair" :key="merged" class="grid gap-5">
      <div v-for="c in colors" :key="c" class="flex flex-wrap gap-3">
        <UButton v-for="v in variants" :key="v" :color="c" :variant="v">{{ c }} {{ v }}</UButton>
        <UButton :color="c" variant="ghost" icon="i-lucide-x" aria-label="Icon" />
        <UBadge v-for="v in variants.slice(0, 4)" :key="v" :color="c" :variant="v as 'solid'">{{ c }}</UBadge>
      </div>
      <div class="flex gap-3"><UButton disabled>Disabled</UButton><UButton loading>Loading</UButton><UFieldGroup><UButton>Left</UButton><UButton variant="outline">Right</UButton></UFieldGroup></div>
      <div class="grid grid-cols-4 gap-4">
        <UFormField label="Name" description="Shown" help="Help"><UInput model-value="Text" /></UFormField>
        <UFormField label="Mail" error="Missing"><UInput icon="i-lucide-mail" /></UFormField>
        <UInput model-value="Disabled" disabled />
        <UInput model-value="Read only" readonly />
        <UInput v-for="v in (['soft', 'subtle', 'ghost', 'none'] as const)" :key="v" :variant="v" :model-value="v" />
        <UTextarea model-value="Lines" />
        <USelect model-value="Two" :items="items" class="w-40" />
        <USelectMenu model-value="Two" :items="items" class="w-40" />
        <UInputMenu model-value="Two" :items="items" class="w-40" />
        <UInputNumber :model-value="3" class="w-40" />
        <UFormField label="Wrong" error="Pick one"><USelectMenu :items="items" class="w-40" /></UFormField>
        <UFormField label="Wrong" error="Pick one"><UInputMenu multiple :items="items" class="w-40" /></UFormField>
        <UFormField label="Wrong" error="Too few"><UInputNumber :model-value="0" class="w-40" /></UFormField>
        <UFormField label="Wrong" error="Add one"><UInputTags class="w-40" /></UFormField>
      </div>
      <div class="flex flex-wrap gap-6">
        <UCheckbox label="Off" /><UCheckbox :model-value="true" label="On" /><UCheckbox model-value="indeterminate" label="Part" /><UCheckbox :model-value="true" disabled label="Disabled" />
        <URadioGroup model-value="One" :items="items" />
        <USwitch label="Off" /><USwitch :model-value="true" label="On" />
        <USwitch :model-value="true" color="neutral" label="Neutral" /><UCheckbox :model-value="true" color="neutral" label="Neutral" />
        <template v-for="mark in (['start', 'hidden'] as const)" :key="mark">
          <UCheckbox variant="card" :indicator="mark" label="Off" /><UCheckbox variant="card" :indicator="mark" :model-value="true" label="On" />
          <URadioGroup v-for="look in (['card', 'table'] as const)" :key="look" :variant="look" :indicator="mark" model-value="One" :items="items" />
        </template>
        <UAvatar alt="Ada Lovelace" />
        <UProgress :model-value="40" class="w-40" /><USlider :model-value="40" class="w-40" />
        <USeparator label="or" class="w-40" />
      </div>
      <div class="grid grid-cols-4 gap-4">
        <UAlert v-for="v in variants.slice(0, 4)" :key="v" :variant="v as 'solid'" color="warning" title="Title" description="Text" />
        <UAlert v-for="v in (['soft', 'subtle'] as const)" :key="v" :data-neutral-alert="v" :variant="v" color="neutral" title="Title" />
        <UCard><template #header>Header</template>Body<template #footer>Footer</template></UCard>
        <UTabs :items="tabs" :content="false" /><UTabs :items="tabs" :content="false" variant="link" />
        <UNavigationMenu :items="nav" orientation="vertical" />
        <UListbox :items="items" model-value="Two" />
        <UPagination :total="50" />
      </div>
      <div class="relative h-56"><UDropdownMenu v-bind="inline" default-open :items="menu"><UButton color="neutral" variant="outline">Menu</UButton></UDropdownMenu></div>
    </div>
  </main>
</template>
