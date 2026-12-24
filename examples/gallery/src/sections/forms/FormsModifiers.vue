<script setup lang="ts">
import { ref } from 'vue'
import { PhCalendarBlank, PhEnvelopeSimple, PhGlobe, PhMagnifyingGlass, PhUser, PhX } from '@phosphor-icons/vue'

const price = ref('49.00')
const site = ref('northwind')
const assignee = ref('Avery Chen')
const query = ref('')
const project = ref('Quarterly review')
const headline = ref('Release notes')
const nickname = ref('')
const username = ref('')
const domain = ref('example.com')
const reference = ref('')
const listName = ref('Weekly digest')
const listLanguage = ref('English')
const phone = ref('5550142')
const summary = ref('This field grows with its content.\nAdd a line to see it.')
const postcode = ref('')
const company = ref('')
const floatValue = ref('')
const stackedValue = ref('')
const startFields = ref([
  { size: '', name: 'default', value: 'Northwind Ops' },
  { size: 'qds-form--label-start-sm', name: 'sm', value: 'Northwind Ops' },
  { size: 'qds-form--label-start-lg', name: 'lg', value: 'Northwind Ops' },
])

const classes = [
  { name: '.qds-form-field', use: 'Wrapper with __header, __label, __hint, __description, __help and __error', place: 'Field anatomy' },
  { name: '.qds-form-field--required', use: 'Required mark on the wrapper label', place: 'Field anatomy' },
  { name: '.qds-form-field--horizontal', use: 'Label column beside the control', place: 'Field anatomy' },
  { name: '.qds-field--required', use: 'Required mark without the required attribute', place: 'Field anatomy' },
  { name: '.qds-field__hint', use: 'Quiet note inside a label slot', place: 'Field anatomy' },
  { name: '.qds-field--ghost', use: 'No frame until hover or focus', place: 'Variants & sizes' },
  { name: '.qds-field--lg', use: 'Large control', place: 'Variants & sizes' },
  { name: '.qds-field--positive', use: 'Success tone', place: 'States' },
  { name: '.qds-field--warning', use: 'Warning tone', place: 'States' },
  { name: '.qds-field-group', use: 'Joined fields and buttons', place: 'Compositions' },
  { name: '.qds-field--stepper', use: 'Number field with its own buttons', place: 'Compositions' },
  { name: '.qds-field--dropzone', use: 'Dashed drop area for QFile', place: 'Compositions' },
  { name: '.qds-kbd', use: 'Keyboard shortcut', place: 'Compositions' },
  { name: '.qds-pin', use: 'One-character code boxes', place: 'Compositions' },
  { name: '.qds-option-group--card', use: 'Options as cards', place: 'Compositions' },
  { name: '.qds-settings-group', use: 'Stack of .qds-settings-card rows', place: 'Settings page' },
  { name: '.qds-uploader--bordered', use: 'Framed uploader', place: 'Selection and pickers' },
  { name: '.qds-button-row', use: 'Wrapping row of form actions', place: 'Selection and pickers' },
]
</script>

<template>
  <q-card class="q-pa-lg" data-test="qds-forms-modifiers">
    <div class="text-h6 qds-display q-mb-xs">Modifiers and props</div>
    <div class="qds-text-muted q-mb-md">Quasar props and slots first, then the classes this package adds.</div>

    <div class="forms-grid">
      <div data-test="qds-forms-modifier-prefix-suffix">
        <code class="forms-caption">prefix, suffix</code>
        <q-input v-model="price" name="forms-modifier-price" label="Price" outlined prefix="€" suffix="per seat" inputmode="decimal" />
      </div>
      <div data-test="qds-forms-modifier-before-after">
        <code class="forms-caption">#before, #after</code>
        <q-input v-model="site" name="forms-modifier-site" label="Site address" outlined>
          <template #before><PhGlobe :size="20" weight="regular" /></template>
          <template #after><q-btn flat no-caps label="Check" aria-label="Check site address" /></template>
        </q-input>
      </div>
      <div data-test="qds-forms-modifier-prepend-append">
        <code class="forms-caption">#prepend, #append</code>
        <q-input v-model="assignee" name="forms-modifier-assignee" label="Assignee" outlined>
          <template #prepend><PhUser :size="16" weight="regular" /></template>
          <template #append>
            <q-btn flat dense round aria-label="Remove assignee" @click="assignee = ''"><PhX :size="16" weight="regular" /></q-btn>
          </template>
        </q-input>
      </div>
      <div data-test="qds-forms-modifier-inner-icons">
        <code class="forms-caption">type="search"</code>
        <q-input v-model="query" name="forms-modifier-query" type="search" label="Search projects" outlined>
          <template #prepend><PhMagnifyingGlass :size="16" weight="regular" /></template>
        </q-input>
      </div>
      <div data-test="qds-forms-modifier-clearable">
        <code class="forms-caption">clearable</code>
        <q-input v-model="project" name="forms-modifier-project" label="Project name" outlined clearable />
      </div>
      <div data-test="qds-forms-modifier-counter">
        <code class="forms-caption">counter, maxlength</code>
        <q-input v-model="headline" name="forms-modifier-headline" label="Headline" outlined counter maxlength="40" />
      </div>
      <div data-test="qds-forms-modifier-hint">
        <code class="forms-caption">hint</code>
        <q-input v-model="nickname" name="forms-modifier-nickname" label="Nickname" outlined hint="Shown to your team" />
      </div>
      <div data-test="qds-forms-modifier-hide-hint">
        <code class="forms-caption">hint, hide-hint</code>
        <q-input v-model="username" name="forms-modifier-username" label="Login name" outlined hint="Appears while the field has focus" hide-hint />
      </div>
      <div data-test="qds-forms-modifier-loading">
        <code class="forms-caption">loading</code>
        <q-input v-model="domain" name="forms-modifier-domain" label="Domain" outlined loading />
      </div>
      <div data-test="qds-forms-modifier-stack-label">
        <code class="forms-caption">stack-label</code>
        <q-input v-model="reference" name="forms-modifier-reference" label="Reference" outlined stack-label />
      </div>
      <div data-test="qds-forms-modifier-mask">
        <code class="forms-caption">mask, fill-mask</code>
        <q-input v-model="phone" name="forms-modifier-phone" type="tel" label="Phone" outlined mask="### - ####" fill-mask unmasked-value />
      </div>
      <div data-test="qds-forms-modifier-autogrow">
        <code class="forms-caption">autogrow</code>
        <q-input v-model="summary" name="forms-modifier-summary" label="Summary" outlined autogrow />
      </div>
      <div data-test="qds-forms-modifier-bottom-slots">
        <code class="forms-caption">bottom-slots, #hint, #counter</code>
        <q-input v-model="postcode" name="forms-modifier-postcode" label="Postcode" outlined bottom-slots>
          <template #hint>Used for <strong>delivery</strong></template>
          <template #counter>Step 2 of 3</template>
        </q-input>
      </div>
      <div data-test="qds-forms-modifier-label-slot">
        <code class="forms-caption">label-slot, .qds-field__hint</code>
        <q-input v-model="company" name="forms-modifier-company" outlined label-slot>
          <template #label>Company <span class="qds-field__hint">Optional</span></template>
        </q-input>
      </div>
      <div data-test="qds-forms-modifier-item-aligned">
        <code class="forms-caption">item-aligned</code>
        <q-list bordered role="none">
          <q-item role="none">
            <q-item-section avatar><PhEnvelopeSimple :size="18" weight="regular" /></q-item-section>
            <q-item-section>Mailing list</q-item-section>
          </q-item>
          <q-input v-model="listName" name="forms-modifier-list-name" label="List name" item-aligned outlined />
          <q-input v-model="listLanguage" name="forms-modifier-list-language" label="Language" item-aligned outlined />
        </q-list>
      </div>
      <div data-test="qds-forms-modifier-float">
        <code class="forms-caption">.qds-field--float</code>
        <q-input v-model="floatValue" name="forms-modifier-float" label="Floating label" outlined class="qds-field--float" />
      </div>
      <div data-test="qds-forms-modifier-stacked-animated">
        <code class="forms-caption">.qds-field--stacked-animated</code>
        <q-input v-model="stackedValue" name="forms-modifier-stacked-animated" label="Stacked label" outlined class="qds-field--stacked-animated">
          <template #prepend><PhCalendarBlank :size="16" weight="regular" /></template>
        </q-input>
      </div>
    </div>

    <div class="text-subtitle2 qds-text-muted q-mt-lg q-mb-sm">Label column</div>
    <div class="forms-grid modifiers-start">
      <div v-for="entry in startFields" :key="entry.name" :data-test="`qds-forms-modifier-label-start-${entry.name}`">
        <code class="forms-caption">.{{ entry.size || 'qds-form--label-start' }}</code>
        <div class="qds-form--label-start" :class="entry.size">
          <q-input v-model="entry.value" :name="`forms-modifier-start-${entry.name}`" label="Workspace" outlined class="qds-field--start" />
        </div>
      </div>
    </div>

    <div class="text-subtitle2 qds-text-muted q-mt-lg q-mb-sm">Class index</div>
    <dl class="modifiers-index" data-test="qds-forms-modifiers-index">
      <div v-for="entry in classes" :key="entry.name" class="modifiers-index__row">
        <dt><code>{{ entry.name }}</code></dt>
        <dd>{{ entry.use }}. <span class="qds-text-muted">See {{ entry.place }}.</span></dd>
      </div>
    </dl>
  </q-card>
</template>

<style scoped src="./forms.css"></style>
<style scoped>
.modifiers-start {
  grid-template-columns: repeat(auto-fill, minmax(min(18rem, 100%), 1fr));
}

.modifiers-index {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(24rem, 100%), 1fr));
  gap: var(--qds-space-md);
  margin: 0;
}

.modifiers-index__row {
  min-width: 0;
}

.modifiers-index dt {
  overflow-wrap: anywhere;
}

.modifiers-index dd {
  margin: 0;
}
</style>
