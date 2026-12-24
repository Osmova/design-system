<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { PhCalendarBlank, PhClock, PhEyedropper, PhPencilSimple, PhPlus, PhTrash } from '@phosphor-icons/vue'
import { ppCheck, ppStar, ppStarFill, ppX } from 'quasar-extras-svg-icons/phosphor-icons-v2'

const colors = ['primary', 'secondary', 'accent', 'positive', 'warning', 'negative', 'info'] as const
const sizes = ['xs', 'sm', 'md', 'lg'] as const

const checked = ref(true)
const unchecked = ref(false)
const partial = ref<boolean | null>(null)
const checkboxDense = ref(true)
const checkboxSizes = reactive<Record<string, boolean>>(Object.fromEntries(sizes.map((size) => [size, true])))
const checkboxColors = reactive<Record<string, boolean>>(Object.fromEntries(colors.map((color) => [color, true])))

const radio = ref('daily')
const radioDense = ref('one')
const radioSize = ref('md')
const radioColor = ref('primary')

const toggleOn = ref(true)
const toggleOff = ref(false)
const toggleIcons = ref(true)
const toggleDense = ref(true)
const toggleSizes = reactive<Record<string, boolean>>(Object.fromEntries(sizes.map((size) => [size, true])))
const toggleColors = reactive<Record<string, boolean>>(Object.fromEntries(colors.map((color) => [color, true])))

const inlineOptions = [
  { label: 'Low', value: 'low' },
  { label: 'Medium', value: 'medium' },
  { label: 'High', value: 'high' },
]
const priority = ref('medium')
const alerts = ref(['low', 'high'])
const switches = ref(['medium'])

const view = ref('week')
const viewOptions = [
  { label: 'Day', value: 'day' },
  { label: 'Week', value: 'week' },
  { label: 'Month', value: 'month' },
]

const volume = ref(40)
const quality = ref(3)
const lockedSlider = ref(60)
const priceRange = ref({ min: 20, max: 70 })
const hours = ref({ min: 9, max: 17 })
const hourLabels = [6, 10, 14, 18].map((value) => ({ value, label: `${value}:00` }))
const lockedRange = ref({ min: 30, max: 60 })
const rating = ref(3)
const fixedRating = ref(4)
const knob = ref(64)

const date = ref('2029/08/17')
const time = ref('10:30')
const color = ref('#4f6bed')

const cities = ['Berlin', 'Lisbon', 'Madrid', 'Oslo', 'Paris', 'Rome', 'Vienna']
const city = ref<string | null>(null)
const cityOptions = ref(cities)
const visited = ref(['Oslo', 'Rome'])
const language = ref<string | null>('French')
const empty = ref<string | null>(null)
const emptyOptions: string[] = []

interface Assignee { label: string; value: string; detail?: string; heading?: boolean; disable?: boolean }
const assignees: Assignee[] = [
  { label: 'Support', value: 'group-support', heading: true, disable: true },
  { label: 'Avery Chen', value: 'avery', detail: 'Online' },
  { label: 'Jordan Blake', value: 'jordan', detail: 'Away' },
  { label: 'Finance', value: 'group-finance', heading: true, disable: true },
  { label: 'Sam Rivera', value: 'sam', detail: 'Online' },
]
const assignee = ref<Assignee | null>(assignees[1])

const note = ref('Agenda: <b>review</b> the release checklist.')
const editorToolbar = [['bold', 'italic', 'underline'], ['unordered', 'ordered'], ['undo', 'redo']]
const taskName = ref('Prepare the monthly report')

const emptyForm = { name: '', email: '', role: null as string | null, terms: false }
const form = reactive({ ...emptyForm })
const formRoles = ['Viewer', 'Editor', 'Admin']
const submitted = ref('')
const formStatus = computed(() => (submitted.value ? `Saved for ${submitted.value}` : ''))
const required = (value: unknown) => Boolean(value) || 'Required'
const validEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value) || 'Enter a complete email address'
const accepted = (value: boolean) => value || 'Accept the terms to continue'

function filterCities(value: string, update: (callback: () => void) => void) {
  update(() => {
    cityOptions.value = cities.filter((name) => name.toLowerCase().includes(value.toLowerCase()))
  })
}

function submitForm() {
  submitted.value = form.name
}

function resetForm() {
  Object.assign(form, emptyForm)
  submitted.value = ''
}
</script>

<template>
  <q-card class="q-pa-lg" data-test="qds-forms-controls">
    <div class="text-h6 ods-display q-mb-xs">Selection and pickers</div>
    <div class="ods-text-muted q-mb-md">Every other form control, with its sizes, colors and states.</div>

    <div class="forms-grid controls-grid">
      <div class="forms-stack" data-test="qds-forms-control-checkbox">
        <code class="forms-caption">QCheckbox</code>
        <div class="forms-row">
          <q-checkbox v-model="checked" name="forms-checkbox-checked" label="Checked" />
          <q-checkbox v-model="unchecked" name="forms-checkbox-unchecked" label="Unchecked" />
          <q-checkbox v-model="partial" name="forms-checkbox-partial" label="Indeterminate" toggle-indeterminate />
        </div>
        <div class="forms-row">
          <q-checkbox v-model="checkboxDense" name="forms-checkbox-dense" label="Dense" dense />
          <q-checkbox :model-value="true" name="forms-checkbox-disabled-on" label="Disabled" disable />
          <q-checkbox :model-value="false" name="forms-checkbox-disabled-off" label="Disabled off" disable />
        </div>
        <div class="forms-row" role="group" aria-label="Checkbox sizes">
          <q-checkbox v-for="size in sizes" :key="size" v-model="checkboxSizes[size]" :name="`forms-checkbox-${size}`" :size="size" :label="size" />
        </div>
        <div class="forms-row" role="group" aria-label="Checkbox colors">
          <q-checkbox v-for="name in colors" :key="name" v-model="checkboxColors[name]" :name="`forms-checkbox-${name}`" :color="name" :aria-label="`Checkbox ${name}`" />
        </div>
      </div>

      <div class="forms-stack" data-test="qds-forms-control-radio">
        <code class="forms-caption">QRadio</code>
        <div class="forms-row" role="radiogroup" aria-label="Digest">
          <q-radio v-model="radio" name="forms-radio" val="daily" label="Daily" />
          <q-radio v-model="radio" name="forms-radio" val="weekly" label="Weekly" />
          <q-radio v-model="radio" name="forms-radio" val="never" label="Disabled" disable />
        </div>
        <div class="forms-row" role="radiogroup" aria-label="Dense radios">
          <q-radio v-model="radioDense" name="forms-radio-dense" val="one" label="Dense" dense />
          <q-radio v-model="radioDense" name="forms-radio-dense" val="two" label="Dense off" dense />
        </div>
        <div class="forms-row" role="radiogroup" aria-label="Radio sizes">
          <q-radio v-for="size in sizes" :key="size" v-model="radioSize" name="forms-radio-size" :val="size" :size="size" :label="size" />
        </div>
        <div class="forms-row" role="radiogroup" aria-label="Radio colors">
          <q-radio v-for="name in colors" :key="name" v-model="radioColor" name="forms-radio-color" :val="name" :color="name" keep-color :aria-label="`Radio ${name}`" />
        </div>
      </div>

      <div class="forms-stack" data-test="qds-forms-control-toggle">
        <code class="forms-caption">QToggle</code>
        <div class="forms-row">
          <q-toggle v-model="toggleOn" name="forms-toggle-on" label="On" />
          <q-toggle v-model="toggleOff" name="forms-toggle-off" label="Off" />
          <q-toggle v-model="toggleIcons" name="forms-toggle-icons" label="With icons" :checked-icon="ppCheck" :unchecked-icon="ppX" />
        </div>
        <div class="forms-row">
          <q-toggle v-model="toggleDense" name="forms-toggle-dense" label="Dense" dense />
          <q-toggle :model-value="true" name="forms-toggle-disabled-on" label="Disabled" disable />
          <q-toggle :model-value="false" name="forms-toggle-disabled-off" label="Disabled off" disable />
        </div>
        <div class="forms-row" role="group" aria-label="Toggle sizes">
          <q-toggle v-for="size in sizes" :key="size" v-model="toggleSizes[size]" :name="`forms-toggle-${size}`" :size="size" :label="size" />
        </div>
        <div class="forms-row" role="group" aria-label="Toggle colors">
          <q-toggle v-for="name in colors" :key="name" v-model="toggleColors[name]" :name="`forms-toggle-${name}`" :color="name" :aria-label="`Toggle ${name}`" />
        </div>
      </div>

      <div class="forms-stack" data-test="qds-forms-control-option-group">
        <code class="forms-caption">QOptionGroup inline</code>
        <q-option-group v-model="priority" name="forms-inline-radio" :options="inlineOptions" inline aria-label="Priority" />
        <q-option-group v-model="alerts" name="forms-inline-checkbox" :options="inlineOptions" type="checkbox" inline aria-label="Alerts" />
        <q-option-group v-model="switches" name="forms-inline-toggle" :options="inlineOptions" type="toggle" inline aria-label="Switches" />
      </div>

      <div class="forms-stack" data-test="qds-forms-control-btn-toggle">
        <code class="forms-caption">QBtnToggle</code>
        <q-btn-toggle v-model="view" name="forms-btn-toggle" :options="viewOptions" unelevated no-caps role="group" aria-label="Calendar view" />
        <q-btn-toggle v-model="view" name="forms-btn-toggle-color" :options="viewOptions" unelevated no-caps toggle-color="primary" role="group" aria-label="Calendar view in color" />
        <q-btn-toggle v-model="view" name="forms-btn-toggle-disabled" :options="viewOptions" unelevated no-caps disable role="group" aria-label="Calendar view, disabled" />
      </div>

      <div class="forms-stack" data-test="qds-forms-control-rating">
        <code class="forms-caption">QRating</code>
        <q-rating v-model="rating" name="forms-rating" :icon="ppStar" :icon-selected="ppStarFill" color="primary" size="sm" aria-label="Your rating" icon-aria-label="Rate" />
        <q-rating v-model="fixedRating" name="forms-rating-readonly" :icon="ppStar" :icon-selected="ppStarFill" color="warning" size="md" readonly aria-label="Average rating" icon-aria-label="Average" />
        <q-rating v-model="fixedRating" name="forms-rating-disabled" :icon="ppStar" :icon-selected="ppStarFill" color="primary" size="sm" disable aria-label="Rating closed" icon-aria-label="Closed" />
      </div>

      <div class="controls-sliders" data-test="qds-forms-control-slider">
        <code class="forms-caption">QSlider</code>
        <q-slider v-model="volume" name="forms-slider" label label-always aria-label="Volume" />
        <q-slider v-model="quality" name="forms-slider-markers" :min="1" :max="5" :step="1" snap markers marker-labels aria-label="Quality" />
        <q-slider v-model="lockedSlider" name="forms-slider-disabled" disable aria-label="Locked slider" />
      </div>

      <div class="controls-sliders" data-test="qds-forms-control-range">
        <code class="forms-caption">QRange</code>
        <q-range v-model="priceRange" name="forms-range" label label-always aria-label="Price range" />
        <q-range v-model="hours" name="forms-range-markers" :min="6" :max="20" :step="1" snap :markers="2" :marker-labels="hourLabels" aria-label="Opening hours" />
        <q-range v-model="lockedRange" name="forms-range-disabled" disable aria-label="Locked range" />
      </div>

      <div class="forms-stack" data-test="qds-forms-control-knob">
        <code class="forms-caption">QKnob</code>
        <div class="forms-row">
          <q-knob v-model="knob" name="forms-knob" show-value size="4.5rem" :thickness="0.18" color="primary" track-color="grey-5" aria-label="Load" />
          <q-knob v-model="knob" name="forms-knob-disabled" show-value size="4.5rem" :thickness="0.18" color="primary" track-color="grey-5" disable aria-label="Load, disabled" />
        </div>
      </div>

      <div data-test="qds-forms-control-date">
        <code class="forms-caption">QInput, QPopupProxy, QDate</code>
        <q-input v-model="date" name="forms-date" label="Due date" outlined mask="####/##/##" :rules="['date']" hide-bottom-space>
          <template #append>
            <q-btn flat dense round aria-label="Choose a date">
              <PhCalendarBlank :size="16" weight="regular" />
              <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                <q-date v-model="date">
                  <div class="row justify-end"><q-btn v-close-popup flat no-caps color="primary" label="Done" /></div>
                </q-date>
              </q-popup-proxy>
            </q-btn>
          </template>
        </q-input>
      </div>

      <div data-test="qds-forms-control-time">
        <code class="forms-caption">QInput, QPopupProxy, QTime</code>
        <q-input v-model="time" name="forms-time" label="Start time" outlined mask="time" :rules="['time']" hide-bottom-space>
          <template #append>
            <q-btn flat dense round aria-label="Choose a time">
              <PhClock :size="16" weight="regular" />
              <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                <q-time v-model="time" format24h>
                  <div class="row justify-end"><q-btn v-close-popup flat no-caps color="primary" label="Done" /></div>
                </q-time>
              </q-popup-proxy>
            </q-btn>
          </template>
        </q-input>
      </div>

      <div data-test="qds-forms-control-color">
        <code class="forms-caption">QInput, QPopupProxy, QColor</code>
        <q-input v-model="color" name="forms-color" label="Label color" outlined>
          <template #prepend><span class="controls-swatch" :style="{ background: color }" /></template>
          <template #append>
            <q-btn flat dense round aria-label="Choose a color">
              <PhEyedropper :size="16" weight="regular" />
              <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                <q-color v-model="color" format-model="hex" />
              </q-popup-proxy>
            </q-btn>
          </template>
        </q-input>
      </div>

      <div data-test="qds-forms-control-select-filter">
        <code class="forms-caption">QSelect use-input, @filter</code>
        <q-select v-model="city" name="forms-select-filter" :options="cityOptions" label="City" outlined use-input fill-input hide-selected input-debounce="0" hint="Type to filter" @filter="filterCities">
          <template #no-option>
            <q-item><q-item-section class="ods-text-muted">No matching city</q-item-section></q-item>
          </template>
        </q-select>
      </div>

      <div data-test="qds-forms-control-select-chips">
        <code class="forms-caption">QSelect multiple, use-chips</code>
        <q-select v-model="visited" name="forms-select-chips" :options="cities" label="Visited cities" outlined multiple use-chips />
      </div>

      <div data-test="qds-forms-control-select-groups">
        <code class="forms-caption">QSelect #option</code>
        <q-select v-model="assignee" name="forms-select-groups" :options="assignees" label="Assign to" outlined>
          <template #option="scope">
            <q-item-label v-if="scope.opt.heading" header>{{ scope.opt.label }}</q-item-label>
            <q-item v-else v-bind="scope.itemProps">
              <q-item-section>
                <q-item-label>{{ scope.opt.label }}</q-item-label>
                <q-item-label caption>{{ scope.opt.detail }}</q-item-label>
              </q-item-section>
            </q-item>
          </template>
        </q-select>
      </div>

      <div data-test="qds-forms-control-select-clearable">
        <code class="forms-caption">QSelect clearable</code>
        <q-select v-model="language" name="forms-select-clearable" :options="['English', 'French', 'German']" label="Language" outlined clearable />
      </div>

      <div data-test="qds-forms-control-select-no-options">
        <code class="forms-caption">QSelect #no-option</code>
        <q-select v-model="empty" name="forms-select-no-options" :options="emptyOptions" label="Template" outlined>
          <template #no-option>
            <q-item><q-item-section class="ods-text-muted">No templates yet</q-item-section></q-item>
          </template>
        </q-select>
      </div>

      <div data-test="qds-forms-control-popup-edit">
        <code class="forms-caption">QPopupEdit</code>
        <q-list bordered role="none">
          <q-item clickable>
            <q-item-section>
              <q-item-label caption>Task</q-item-label>
              <q-item-label>{{ taskName }}</q-item-label>
            </q-item-section>
            <q-item-section side><PhPencilSimple :size="16" weight="regular" /></q-item-section>
            <q-popup-edit v-slot="scope" v-model="taskName" buttons>
              <q-input v-model="scope.value" name="forms-popup-edit" label="Task name" outlined autofocus @keyup.enter="scope.set" />
            </q-popup-edit>
          </q-item>
        </q-list>
      </div>

    </div>

    <div class="forms-grid controls-pair q-mt-xl">
      <div data-test="qds-forms-control-uploader">
        <code class="forms-caption">QUploader .ods-uploader--bordered</code>
        <q-uploader class="ods-uploader--bordered full-width" multiple no-thumbnails hide-upload-btn :auto-upload="false">
          <template #header="scope">
            <div class="row no-wrap items-center q-pa-sm">
              <div class="col">
                <div class="text-weight-medium">Documents</div>
                <div class="text-caption">{{ scope.files.length }} selected, {{ scope.uploadSizeLabel }}</div>
              </div>
              <q-btn flat dense round aria-label="Remove all files" :disable="scope.files.length === 0" @click="scope.removeQueuedFiles">
                <PhTrash :size="16" weight="regular" />
              </q-btn>
              <span class="relative-position">
                <q-btn flat dense round aria-label="Add files" @click="scope.pickFiles">
                  <PhPlus :size="16" weight="regular" />
                </q-btn>
                <q-uploader-add-trigger />
              </span>
            </div>
          </template>
        </q-uploader>
      </div>

      <div data-test="qds-forms-control-editor">
        <code class="forms-caption">QEditor</code>
        <q-editor v-model="note" min-height="7rem" :toolbar="editorToolbar" aria-label="Meeting note" />
      </div>
    </div>

    <div class="text-subtitle2 ods-text-muted q-mt-xl q-mb-sm">Complete form</div>
    <q-form class="controls-form" greedy novalidate aria-label="Invite a member" data-test="qds-forms-control-form" @submit="submitForm" @reset="resetForm">
      <div class="forms-grid">
        <q-input v-model="form.name" name="forms-form-name" label="Name" outlined required autocomplete="off" lazy-rules :rules="[required]" />
        <q-input v-model="form.email" name="forms-form-email" type="email" label="Work email" outlined required autocomplete="off" lazy-rules :rules="[required, validEmail]" />
        <q-select v-model="form.role" name="forms-form-role" :options="formRoles" label="Member role" outlined class="ods-field--required" lazy-rules :rules="[required]" />
      </div>
      <q-field :model-value="form.terms" borderless dense lazy-rules :rules="[accepted]">
        <template #control>
          <q-checkbox v-model="form.terms" name="forms-form-terms" label="I accept the terms" />
        </template>
      </q-field>
      <div class="ods-button-row">
        <q-btn type="submit" unelevated no-caps color="primary" label="Send invite" />
        <q-btn type="reset" flat no-caps label="Reset" />
        <span role="status" class="ods-text-muted">{{ formStatus }}</span>
      </div>
    </q-form>
  </q-card>
</template>

<style scoped src="./forms.css"></style>
<style scoped>
.controls-grid {
  grid-template-columns: repeat(auto-fill, minmax(min(19rem, 100%), 1fr));
  gap: var(--ods-space-xl) var(--ods-space-lg);
}

.controls-pair {
  grid-template-columns: repeat(auto-fit, minmax(min(24rem, 100%), 1fr));
}

.controls-sliders {
  display: grid;
  gap: var(--ods-space-md);
  padding-inline: var(--ods-space-sm);
}

.controls-sliders .forms-caption {
  margin-block-end: var(--ods-space-xl);
  margin-inline: calc(-1 * var(--ods-space-sm));
}

.controls-swatch {
  width: 1rem;
  height: 1rem;
  border-radius: var(--ods-radius-control);
}

.controls-form {
  display: grid;
  gap: var(--ods-space-md);
}
</style>
