import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, reactive, watch } from 'vue'
import { useQuasar } from 'quasar'
import { ppBell, ppCheck, ppHeart, ppMagnifyingGlass, ppPlus, ppStar, ppX } from 'quasar-extras-svg-icons/phosphor-icons-v2'

// Playground and States render a BARE Quasar component with Storybook args.
// Gallery demos are never copied here: they stay single-source in examples/gallery (see section.ts).
type Props = Record<string, unknown>

export const ICONS = { plus: ppPlus, check: ppCheck, star: ppStar, bell: ppBell, heart: ppHeart, search: ppMagnifyingGlass, close: ppX } as const
export const COLORS = ['primary', 'secondary', 'accent', 'positive', 'negative', 'warning', 'info', 'dark'] as const
export const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const

/** Docs page parameters: a one-line summary and the Quasar API page (path under quasar.dev). */
export function docs(summary: string, quasarPath: string) {
  return { docs: { description: { component: `${summary} [Quasar API](https://quasar.dev/${quasarPath})` } } }
}

export interface ComponentDef {
  /** Element tag, e.g. `q-btn`. `component :is="{A}.type"` is allowed; `{A}` becomes the raw props expression. */
  tag: string
  /** Playground args: also the Controls. Booleans, numbers and strings infer their control. */
  args?: Props
  /** Extra select controls (value list). Keys without a default stay unset. */
  options?: Record<string, readonly string[]>
  /** Props whose value is picked from ICONS. */
  icons?: string[]
  /** v-model values by name (`modelValue`, `ticked`, ...). Controls show them; the story keeps them live. */
  models?: Props
  /** Default slot template inside the tag. `A` is the raw props expression (`args.text`, `cell.props.text`). */
  body?: string | ((A: string) => string)
  /** Wraps the element template. `S` is the model state expression, `A` the raw props expression, `K` a template expression unique per rendered cell (for per-cell refs). */
  wrap?: (inner: string, S: string, A: string, K: string) => string
  /** Raw attribute string appended to the tag (handlers, refs). */
  attrs?: string
  /** Args kept out of v-bind (consumed by the template only). */
  omit?: string[]
  /** Setup extras exposed to templates (handlers, data). */
  extra?: () => Props
  /** Props merged into every States cell (before the cell's own props). */
  base?: Props
  /** States matrix: [name, props]. The first entry is also the local-dark and focus cell. */
  states?: Array<[string, Props]>
  /** Cell minimum width (CSS length). */
  cell?: string
  /** No programmatic-focus cell (non-focusable components). */
  noFocus?: boolean
  /** No local-dark cell. */
  noDark?: boolean
}

const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
const closing = (tag: string) => tag.split(' ')[0]

function argTypesFor(def: ComponentDef): Record<string, unknown> {
  const types: Record<string, unknown> = {}
  for (const [key, value] of Object.entries({ ...def.models, ...def.args })) {
    // Explicit control types: the preview color matcher would otherwise turn `keepColor`/`bgColor` into color pickers.
    if (typeof value === 'boolean') types[key] = { control: { type: 'boolean' } }
    else if (typeof value === 'number') types[key] = { control: { type: 'number' } }
    else if (typeof value === 'string') types[key] = { control: { type: 'text' } }
    else types[key] = { control: { type: 'object' } }
  }
  for (const [key, list] of Object.entries(def.options ?? {})) {
    types[key] = { control: { type: 'select' }, options: ['', ...list], mapping: { '': undefined } }
  }
  for (const key of def.icons ?? []) {
    types[key] = { control: { type: 'select' }, options: ['none', ...Object.keys(ICONS)], mapping: { none: undefined, ...ICONS } }
  }
  return types
}

function templateFor(def: ComponentDef, S: string, A: string, K: string, bind: string): string {
  const models = Object.keys(def.models ?? {}).map((key) =>
    `:${kebab(key)}="${S}.${key}" @update:${kebab(key)}="${S}.${key} = $event"`).join(' ')
  const body = typeof def.body === 'function' ? def.body(A) : (def.body ?? '')
  const tag = def.tag.replace('{A}', A)
  const el = `<${tag} v-bind="${bind}" ${models} ${def.attrs ?? ''}>${body}</${closing(def.tag)}>`
  return def.wrap ? def.wrap(el, S, A, K) : el
}

export function componentStories(def: ComponentDef): { Playground: StoryObj; States: StoryObj } {
  const hidden = new Set([...Object.keys(def.models ?? {}), ...(def.omit ?? [])])
  const rest = (props: Props): Props => Object.fromEntries(Object.entries(props).filter(([key]) => !hidden.has(key)))
  const modelKeys = Object.keys(def.models ?? {})

  const Playground: StoryObj = {
    args: { ...def.models, ...def.args },
    argTypes: argTypesFor(def) as StoryObj['argTypes'],
    render: (args: Props) => ({
      setup() {
        const m = reactive<Props>(Object.fromEntries(modelKeys.map((key) => [key, args[key]])))
        for (const key of modelKeys) watch(() => args[key], (value) => { m[key] = value })
        return { m, args, bound: computed(() => rest(args)), icons: ICONS, ...def.extra?.() }
      },
      template: `<div class="qds-sb-playground">${templateFor(def, 'm', 'args', "'playground'", 'bound')}</div>`,
    }),
  }

  const cells: Array<[string, Props]> = (def.states ?? [['default', {}]]).map(([name, props]) => [name, { ...def.base, ...props }])
  if (!def.noFocus) cells.push(['focus (programmatic)', cells[0][1]])
  const cellTemplate = templateFor(def, 'cell.props', 'cell.props', 'cell.name', 'rest(cell.props)')
  const darkCell = def.noDark ? '' : `
    <div class="qds-sb-cell" data-state="local dark"><span class="qds-sb-label">local dark</span>
      <q-card dark flat class="qds-sb-dark">${templateFor(def, 'dark.props', 'dark.props', "'dark'", 'rest(dark.props)')}</q-card>
    </div>`

  const States: StoryObj = {
    render: () => ({
      setup() {
        const make = (props: Props) => reactive({ props: { ...props } })
        return {
          cells: cells.map(([name, props]) => ({ name, ...make(props) })),
          dark: make(cells[0][1]),
          rest, icons: ICONS, ...def.extra?.(),
        }
      },
      template: `
        <div class="qds-sb-matrix" style="--qds-sb-cell: ${def.cell ?? '14rem'}">
          <div v-for="cell in cells" :key="cell.name" class="qds-sb-cell" :data-state="cell.name">
            <span class="qds-sb-label">{{ cell.name }}</span>
            ${cellTemplate}
          </div>${darkCell}
        </div>
        <p class="qds-sb-note">Hover and press states need the pointer: use any cell. Focus is applied programmatically.</p>`,
    }),
    play: def.noFocus ? undefined : async ({ canvasElement }) => {
      canvasElement
        .querySelector<HTMLElement>('[data-state="focus (programmatic)"] :is(button, input, textarea, select, [tabindex]:not([tabindex="-1"]))')
        ?.focus()
    },
  }

  return { Playground, States }
}

export interface PluginDef {
  /** Quasar plugin accessor. Receives `$q` and the current args. */
  run: ($q: ReturnType<typeof useQuasar>, args: Props) => void
  args?: Props
  options?: Record<string, readonly string[]>
  /** Trigger buttons: [label, args override]. */
  states: Array<[string, Props]>
}

export function pluginStories(def: PluginDef): { Playground: StoryObj; States: StoryObj } {
  const argTypes = argTypesFor({ tag: '', args: def.args, options: def.options }) as StoryObj['argTypes']
  return {
    Playground: {
      args: def.args,
      argTypes,
      render: (args: Props) => ({
        setup() {
          const $q = useQuasar()
          return { trigger: () => def.run($q, args) }
        },
        template: '<q-btn color="primary" no-caps label="Trigger" @click="trigger" />',
      }),
    },
    States: {
      render: () => ({
        setup() {
          const $q = useQuasar()
          return { states: def.states, trigger: (props: Props) => def.run($q, { ...def.args, ...props }) }
        },
        template: `
          <div class="qds-sb-matrix" style="--qds-sb-cell: 12rem">
            <div v-for="[name, props] in states" :key="name" class="qds-sb-cell" :data-state="name">
              <span class="qds-sb-label">{{ name }}</span>
              <q-btn outline color="primary" no-caps :label="name" @click="trigger(props)" />
            </div>
          </div>`,
      }),
    },
  }
}

export type { Meta }
