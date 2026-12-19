import type { Meta } from '@storybook/vue3-vite'
import { componentStories, docs } from '../../component'

export default { title: 'Components/Feedback/QAjaxBar', tags: ['autodocs'], parameters: docs('A thin progress bar for background requests.', 'vue-components/ajax-bar') } satisfies Meta

const c = componentStories({
  tag: 'q-ajax-bar',
  args: { position: 'top', color: 'primary', size: '4px', reverse: false, skipHijack: true },
  options: { position: ['top', 'right', 'bottom', 'left'] },
  extra: () => {
    const bars = new Map<string, { start: () => void; stop: () => void }>()
    return { setBar: (key: string, el: unknown) => { bars.set(key, el as { start: () => void; stop: () => void }) }, barDo: (key: string, op: 'start' | 'stop') => bars.get(key)?.[op]() }
  },
  attrs: ':ref="(el) => setBar(K, el)"',
  wrap: (inner, _S, _A, K) => `<div><q-btn color="primary" no-caps label="Start" @click="barDo(${K}, 'start')" /> <q-btn flat no-caps label="Stop" @click="barDo(${K}, 'stop')" />${inner.replace('setBar(K', `setBar(${K}`)}</div>`,
  states: [['top', { skipHijack: true }]],
  noFocus: true,
  noDark: true,
})

export const Playground = c.Playground
export const States = c.States
