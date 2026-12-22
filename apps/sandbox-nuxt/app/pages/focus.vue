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
    <!-- Parts that draw the focus of an element inside them (`has-focus-visible:`). -->
    <div id="focus-tags"><UInputTags :default-value="['One']" class="w-48" /></div>
    <div id="focus-tags-soft"><UInputTags :default-value="['One']" variant="soft" class="w-48" /></div>
    <UFormField id="focus-tags-invalid" label="Tags" error="Add a tag">
      <UInputTags class="w-48" />
    </UFormField>
    <div id="focus-menu-multiple"><UInputMenu multiple :items="items" :default-value="['One']" class="w-48" /></div>
    <div id="focus-date"><UInputDate class="w-48" /></div>
    <div id="focus-time"><UInputTime class="w-48" /></div>
    <div id="focus-rating"><UInputRating :default-value="2" /></div>
    <div id="focus-user"><UUser name="Ada" description="Author" to="/blank.html" /></div>
    <div id="focus-filter"><UListbox :items="entries" value-key="label" filter class="w-48" /></div>
    <div id="focus-card"><UCheckbox variant="card" label="Card" class="w-48" /></div>
    <div id="focus-prompt"><UChatPrompt :autofocus="false" class="w-72" /></div>
    <div id="focus-prompt-editor">
      <UChatPrompt class="w-72"><template #body><div contenteditable="true" role="textbox" aria-label="Message" class="outline-none">Text</div></template></UChatPrompt>
    </div>
    <div id="focus-radio-card"><URadioGroup variant="card" :items="items" /></div>
    <div id="focus-feature"><UPageFeature title="Feature" to="/blank.html" /></div>
    <!-- Its ring follows the focused field: only the invalid one turns it to the error colour. -->
    <div id="focus-tool">
      <UChatTool text="Tool" variant="card" default-open class="w-72">
        <UInput id="focus-tool-valid" aria-label="Valid" />
        <UInput id="focus-tool-invalid" aria-label="Invalid" aria-invalid="true" />
      </UChatTool>
    </div>
    <!-- Linked cards (`has-[>a:focus-visible]:`). -->
    <div id="focus-page-card"><UPageCard title="Card" to="/blank.html" variant="soft" class="w-72" /></div>
    <div id="focus-page-card-field">
      <UPageCard title="Card" to="/blank.html" class="w-72"><UTextarea aria-label="Notes" class="relative z-1" /></UPageCard>
    </div>
    <div id="focus-blog-post"><UBlogPost title="Post" to="/blank.html" variant="naked" class="w-72" /></div>
    <div id="focus-banner" class="w-72"><UBanner title="Banner" to="/blank.html" /></div>
    <div id="focus-prose-card" class="w-72"><ProseCard title="Prose card" to="/blank.html" /></div>
    <div id="focus-prose-callout" class="w-72"><ProseCallout to="/blank.html">Callout</ProseCallout></div>
    <!-- Not measured for focus: the other bordered fields, for the edge measurements. -->
    <div id="edge-number"><UInputNumber class="w-48" /></div>
  </main>
</template>
