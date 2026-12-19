import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Feedback/QSpinner', tags: ['autodocs'], parameters: docs('One spinner at a time; pick any member of the family.', 'vue-components/spinners') } satisfies Meta

const c = componentStories({
  tag: 'component :is="{A}.type"',
  args: { type: 'QSpinner', size: '2rem', color: 'primary', thickness: 5 },
  options: { type: ['QSpinner', 'QSpinnerAudio', 'QSpinnerBall', 'QSpinnerBars', 'QSpinnerBox', 'QSpinnerClock', 'QSpinnerComment', 'QSpinnerCube', 'QSpinnerDots', 'QSpinnerFacebook', 'QSpinnerGears', 'QSpinnerGrid', 'QSpinnerHearts', 'QSpinnerHourglass', 'QSpinnerInfinity', 'QSpinnerIos', 'QSpinnerOrbit', 'QSpinnerOval', 'QSpinnerPie', 'QSpinnerPuff', 'QSpinnerRadio', 'QSpinnerRings', 'QSpinnerTail'] },
  omit: ['type'],
  states: ['QSpinner', 'QSpinnerAudio', 'QSpinnerBall', 'QSpinnerBars', 'QSpinnerBox', 'QSpinnerClock', 'QSpinnerComment', 'QSpinnerCube', 'QSpinnerDots', 'QSpinnerFacebook', 'QSpinnerGears', 'QSpinnerGrid', 'QSpinnerHearts', 'QSpinnerHourglass', 'QSpinnerInfinity', 'QSpinnerIos', 'QSpinnerOrbit', 'QSpinnerOval', 'QSpinnerPie', 'QSpinnerPuff', 'QSpinnerRadio', 'QSpinnerRings', 'QSpinnerTail'].map((name) => [name, { type: name, size: '2rem', color: 'primary' }]) as Array<[string, Record<string, unknown>]>,
  cell: '10rem',
  noFocus: true,
})

export const Playground = c.Playground
export const States = c.States
