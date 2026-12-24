<script setup lang="ts">
import { computed, reactive, ref, useId } from 'vue'
import { QFile, QInput, QSelect } from 'quasar'
import { PhTag } from '@phosphor-icons/vue'

type Position = '' | 'top' | 'border' | 'inside' | 'start'

const groupId = useId()
const position = ref<Position>('')
const motion = ref('')
const fieldStyle = ref('outlined')
const size = ref('')
const placeholder = ref(false)
const prependIcon = ref(false)

const positionOptions = [
  { label: 'Variant default', value: '' },
  { label: 'Top', value: 'top' },
  { label: 'Border', value: 'border' },
  { label: 'Inside', value: 'inside' },
  { label: 'Start', value: 'start' },
]
const motionOptions = [
  { label: 'Variant default', value: '' },
  { label: 'Animated', value: 'animated' },
  { label: 'Static', value: 'static' },
]
const styleOptions = ['outlined', 'filled', 'standout', 'standard', 'borderless', 'ghost'].map((value) => ({
  label: value[0].toUpperCase() + value.slice(1),
  value,
}))
const sizeOptions = [
  { label: 'Dense', value: 'dense' },
  { label: 'Default', value: '' },
  { label: 'Large', value: 'lg' },
]

function positionClass(value: Position) {
  if (!value) return ''
  return value === 'start' ? 'qds-field--start' : `qds-field--label-${value}`
}

const styleProp = computed(() => (fieldStyle.value === 'ghost' ? 'borderless' : fieldStyle.value))
const fieldClass = computed(() => [
  positionClass(position.value),
  motion.value && `qds-field--label-${motion.value}`,
  fieldStyle.value === 'ghost' && 'qds-field--ghost',
  size.value === 'lg' && 'qds-field--lg',
].filter(Boolean).join(' '))
const snippet = computed(() => {
  const attributes = [styleProp.value]
  if (size.value === 'dense') attributes.push('dense')
  if (fieldClass.value) attributes.push(`class="${fieldClass.value}"`)
  return `<q-input ${attributes.join(' ')} label="Name" />`
})

const roles = ['Viewer', 'Editor', 'Admin']
const teams = ['Design', 'Support', 'Finance']
const fields = [
  { key: 'text', is: QInput, text: true, props: { label: 'Full name' } },
  { key: 'value', is: QInput, text: true, props: { label: 'Workspace' } },
  { key: 'textarea', is: QInput, text: true, props: { label: 'Notes', type: 'textarea', rows: 3 } },
  { key: 'select', is: QSelect, text: false, props: { label: 'Role', options: roles } },
  { key: 'chips', is: QSelect, text: false, props: { label: 'Teams', options: teams, multiple: true, useChips: true } },
  { key: 'file', is: QFile, text: false, props: { label: 'Attachment' } },
  { key: 'date', is: QInput, text: false, props: { label: 'Start date', type: 'date' } },
  { key: 'number', is: QInput, text: true, props: { label: 'Budget', type: 'number', prefix: '€', suffix: 'per month' } },
  { key: 'error', is: QInput, text: true, props: { label: 'Email', error: true, errorMessage: 'Enter a complete email address' } },
  { key: 'disabled', is: QInput, text: true, props: { label: 'Region', disable: true } },
]
const values = reactive<Record<string, unknown>>({
  text: '',
  value: 'Northwind Ops',
  textarea: '',
  select: null,
  chips: ['Design', 'Support'],
  file: null,
  date: '',
  number: '',
  error: 'ops@',
  disabled: '',
})

const positions = ['top', 'border', 'inside', 'start'] as const
const states = [
  { name: 'empty', label: 'Empty', props: {} },
  { name: 'placeholder', label: 'Placeholder', props: { placeholder: 'Type here' } },
  { name: 'filled', label: 'Filled', props: {} },
  { name: 'error', label: 'Error', props: { error: true, errorMessage: 'Check this value' } },
]
const cells = reactive<Record<string, string>>(Object.fromEntries(
  positions.flatMap((name) => states.map((state) => [`${name}-${state.name}`, state.name === 'filled' ? 'Northwind' : ''])),
))
</script>

<template>
  <q-card class="q-pa-lg" data-test="qds-forms-labels">
    <div class="text-h6 qds-display q-mb-xs">Labels</div>
    <div class="qds-text-muted q-mb-md">
      Pick where the label sits and whether it moves. Set it on one field, or on a form or the body with <code>.qds-fields--label-*</code>.
      By default, outlined fields use an animated label on the border. Other field styles, and every field in win, shadcn and ink, use a static label on top.
    </div>

    <div data-test="qds-forms-labels-playground">
      <div class="labels-controls">
        <div class="labels-control">
          <span :id="`${groupId}-position`" class="forms-caption">Position</span>
          <q-btn-toggle v-model="position" name="forms-labels-position" :options="positionOptions" unelevated no-caps role="group" :aria-labelledby="`${groupId}-position`" />
        </div>
        <div class="labels-control">
          <span :id="`${groupId}-motion`" class="forms-caption">Motion</span>
          <q-btn-toggle v-model="motion" name="forms-labels-motion" :options="motionOptions" unelevated no-caps role="group" :aria-labelledby="`${groupId}-motion`" />
        </div>
        <div class="labels-control">
          <span :id="`${groupId}-style`" class="forms-caption">Field style</span>
          <q-btn-toggle v-model="fieldStyle" name="forms-labels-style" :options="styleOptions" unelevated no-caps role="group" :aria-labelledby="`${groupId}-style`" />
        </div>
        <div class="labels-control">
          <span :id="`${groupId}-size`" class="forms-caption">Size</span>
          <q-btn-toggle v-model="size" name="forms-labels-size" :options="sizeOptions" unelevated no-caps role="group" :aria-labelledby="`${groupId}-size`" />
        </div>
        <div class="forms-row">
          <q-toggle v-model="placeholder" name="forms-labels-placeholder" label="Placeholder" />
          <q-toggle v-model="prependIcon" name="forms-labels-prepend" label="Prepend icon" />
        </div>
      </div>

      <code class="labels-snippet" data-test="qds-forms-labels-snippet">{{ snippet }}</code>
      <p v-if="position === 'start'" class="qds-text-muted q-mb-md">
        Start needs <code>.qds-form--label-start</code> on the form. On narrow screens the label returns to the field.
      </p>

      <div class="forms-grid" :class="{ 'qds-form--label-start labels-grid--start': position === 'start' }">
        <div v-for="field in fields" :key="field.key" :data-test="`qds-forms-labels-field-${field.key}`">
          <component
            :is="field.is"
            v-model="values[field.key]"
            v-bind="{ ...field.props, [styleProp]: true }"
            :name="`forms-labels-${field.key}`"
            :dense="size === 'dense'"
            :class="fieldClass"
            :placeholder="placeholder && field.text ? 'Type here' : undefined"
          >
            <template v-if="prependIcon" #prepend><PhTag :size="16" weight="regular" /></template>
          </component>
        </div>
      </div>
    </div>

    <div class="text-subtitle2 qds-text-muted q-mt-xl q-mb-sm">All positions, without motion (<code>.qds-fields--label-static</code>)</div>
    <div class="labels-matrix qds-fields--label-static" data-test="qds-forms-labels-matrix">
      <div v-for="name in positions" :key="name" class="labels-matrix__row" :class="{ 'qds-form--label-start-sm labels-matrix__row--start': name === 'start' }" role="group" :aria-label="`Label ${name}`">
        <code class="labels-matrix__name">.{{ positionClass(name) }}</code>
        <div v-for="state in states" :key="state.name" :data-test="`qds-forms-label-${name}-${state.name}`">
          <q-input
            v-model="cells[`${name}-${state.name}`]"
            v-bind="state.props"
            :name="`forms-label-${name}-${state.name}`"
            :label="state.label"
            :class="positionClass(name)"
            outlined
          />
        </div>
      </div>
    </div>
  </q-card>
</template>

<style scoped src="./forms.css"></style>
<style scoped>
.labels-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--qds-space-md) var(--qds-space-xl);
}

.labels-control {
  min-width: 0;
  max-width: 100%;
}

.labels-control .forms-caption {
  margin-block-end: var(--qds-space-xs);
}

.labels-snippet {
  display: block;
  margin-block: var(--qds-space-lg);
  overflow-wrap: anywhere;
  user-select: all;
}

.labels-grid--start {
  grid-template-columns: repeat(auto-fill, minmax(min(22rem, 100%), 1fr));
}

.labels-matrix,
.labels-matrix__row {
  display: grid;
  gap: var(--qds-space-md);
}

.labels-matrix__row {
  grid-template-columns: 7rem repeat(4, minmax(0, 1fr));
  align-items: start;
}

.labels-matrix__name {
  align-self: start;
  padding-block-start: var(--qds-space-sm);
  overflow-wrap: anywhere;
}

.labels-matrix__row--start {
  grid-template-columns: 7rem repeat(2, minmax(0, 1fr));
}

.labels-matrix__row--start .labels-matrix__name {
  grid-row: span 2;
}

@media (max-width: 60rem) {
  .labels-matrix__row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .labels-matrix__row .labels-matrix__name { grid-area: auto / 1 / auto / -1; }
}

@media (max-width: 45rem) {
  .labels-matrix__row { grid-template-columns: minmax(0, 1fr); }
}
</style>
