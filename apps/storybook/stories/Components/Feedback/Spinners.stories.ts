import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { COLORS, docs } from '../../component'

export default { title: 'Components/Feedback/Spinners', tags: ['autodocs'], parameters: docs('The whole QSpinner family in one grid; size and colour follow the controls.', 'vue-components/spinners') } satisfies Meta

const cell = (tag: string) => `<div class="ods-sb-cell" data-state="${tag}"><span class="ods-sb-label">${tag}</span>`

export const Family: StoryObj = {
  args: { size: '2rem', color: 'primary' },
  argTypes: { size: { control: { type: 'text' } }, color: { control: { type: 'select' }, options: COLORS } },
  render: (args) => ({
    setup: () => ({ args }),
    template: `
      <div class="ods-sb-matrix" style="--ods-sb-cell: 9rem">
        ${cell('q-spinner')}<q-spinner v-bind="args" /></div>
        ${cell('q-spinner-audio')}<q-spinner-audio v-bind="args" /></div>
        ${cell('q-spinner-ball')}<q-spinner-ball v-bind="args" /></div>
        ${cell('q-spinner-bars')}<q-spinner-bars v-bind="args" /></div>
        ${cell('q-spinner-box')}<q-spinner-box v-bind="args" /></div>
        ${cell('q-spinner-clock')}<q-spinner-clock v-bind="args" /></div>
        ${cell('q-spinner-comment')}<q-spinner-comment v-bind="args" /></div>
        ${cell('q-spinner-cube')}<q-spinner-cube v-bind="args" /></div>
        ${cell('q-spinner-dots')}<q-spinner-dots v-bind="args" /></div>
        ${cell('q-spinner-facebook')}<q-spinner-facebook v-bind="args" /></div>
        ${cell('q-spinner-gears')}<q-spinner-gears v-bind="args" /></div>
        ${cell('q-spinner-grid')}<q-spinner-grid v-bind="args" /></div>
        ${cell('q-spinner-hearts')}<q-spinner-hearts v-bind="args" /></div>
        ${cell('q-spinner-hourglass')}<q-spinner-hourglass v-bind="args" /></div>
        ${cell('q-spinner-infinity')}<q-spinner-infinity v-bind="args" /></div>
        ${cell('q-spinner-ios')}<q-spinner-ios v-bind="args" /></div>
        ${cell('q-spinner-orbit')}<q-spinner-orbit v-bind="args" /></div>
        ${cell('q-spinner-oval')}<q-spinner-oval v-bind="args" /></div>
        ${cell('q-spinner-pie')}<q-spinner-pie v-bind="args" /></div>
        ${cell('q-spinner-puff')}<q-spinner-puff v-bind="args" /></div>
        ${cell('q-spinner-radio')}<q-spinner-radio v-bind="args" /></div>
        ${cell('q-spinner-rings')}<q-spinner-rings v-bind="args" /></div>
        ${cell('q-spinner-tail')}<q-spinner-tail v-bind="args" /></div>
      </div>`,
  }),
}
